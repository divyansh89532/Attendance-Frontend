import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";

function WebcamDetection({
  section,
  backendURI,
  setErrorMessage,
  setLoading,
  setShowConfirmation,
  loading,
  showConfirmation,
}) {
  const [latestImage, setLatestImage] = useState(null);
  // 🔹 changed from identifiedNames (strings) -> identifiedUsers (objects {id, name, confidence?})
  const [identifiedUsers, setIdentifiedUsers] = useState([]);
  const [registeredUsers, setRegisteredUsers] = useState([]);
  const [attendance, setAttendance] = useState([]);

  const [detecting, setDetecting] = useState(false);
  const [hasProcessedFrame, setHasProcessedFrame] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const captureIntervalRef = useRef(null);
  const latestRequestControllerRef = useRef(null);
  const streamRef = useRef(null);

  const isSendingRef = useRef(false);
  const lastStoppedAtRef = useRef(0);
  const isDetectingRef = useRef(false);

  const RESTART_DEBOUNCE_MS = 300;

  // open webcam on mount and clean up on unmount
  useEffect(() => {
    setShowConfirmation(false);
    setErrorMessage("");
    setLatestImage(null);
    setIdentifiedUsers([]); // 🔹 clear objects
    setRegisteredUsers([]);
    setAttendance([]);
    setHasProcessedFrame(false);

    let mounted = true;
    navigator.mediaDevices
      .getUserMedia({ video: true })
      .then((s) => {
        if (!mounted) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = s;
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          videoRef.current.play().catch(() => {});
        }
      })
      .catch(() => {
        setErrorMessage("Unable to access webcam. Please check permissions.");
      });

    return () => {
      mounted = false;
      if (streamRef.current) {
        try {
          streamRef.current.getTracks().forEach((t) => t.stop());
        } catch {}
        streamRef.current = null;
      }
      if (captureIntervalRef.current) {
        clearInterval(captureIntervalRef.current);
        captureIntervalRef.current = null;
      }
      if (latestRequestControllerRef.current) {
        try {
          latestRequestControllerRef.current.abort();
        } catch {}
        latestRequestControllerRef.current = null;
      }
      isSendingRef.current = false;
      isDetectingRef.current = false;
      setDetecting(false);
      setHasProcessedFrame(false);
      setLatestImage(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ensure the video element is ready/playing
  const ensureVideoPlaying = async (timeout = 2000) => {
    const v = videoRef.current;
    if (!v) return false;
    if (!v.srcObject && streamRef.current) v.srcObject = streamRef.current;
    try {
      const playResult = v.play();
      if (playResult && playResult.then) await playResult;
    } catch {}
    const start = Date.now();
    while (Date.now() - start < timeout) {
      if (v.readyState >= 2 && !v.paused) return true;
      await new Promise((r) => setTimeout(r, 100));
    }
    return v.readyState >= 2;
  };

  const stopDetectionOnly = () => {
    if (captureIntervalRef.current) {
      clearInterval(captureIntervalRef.current);
      captureIntervalRef.current = null;
    }
    if (latestRequestControllerRef.current) {
      try {
        latestRequestControllerRef.current.abort();
      } catch {}
      latestRequestControllerRef.current = null;
    }
    lastStoppedAtRef.current = Date.now();
    isSendingRef.current = false;
    isDetectingRef.current = false;
    setDetecting(false);
    // 🔹 keep hasProcessedFrame/attendance so UI keeps showing the last seen list
  };

  const startDetection = async () => {
    if (Date.now() - lastStoppedAtRef.current < RESTART_DEBOUNCE_MS) return;
    if (isDetectingRef.current) return;

    if (!streamRef.current) {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: true });
        streamRef.current = s;
        if (videoRef.current) videoRef.current.srcObject = s;
      } catch {
        setErrorMessage("Webcam not available.");
        return;
      }
    }

    let ready = await ensureVideoPlaying(3000);
    if (!ready) {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: true });
        if (streamRef.current && streamRef.current !== s) {
          try {
            streamRef.current.getTracks().forEach((t) => t.stop());
          } catch {}
        }
        streamRef.current = s;
        if (videoRef.current) videoRef.current.srcObject = s;
        ready = await ensureVideoPlaying(2000);
      } catch {}
    }

    if (!videoRef.current || !videoRef.current.srcObject) {
      setErrorMessage("Webcam not available.");
      return;
    }

    if (captureIntervalRef.current) clearInterval(captureIntervalRef.current);
    if (latestRequestControllerRef.current) {
      try {
        latestRequestControllerRef.current.abort();
      } catch {}
      latestRequestControllerRef.current = null;
    }
    isSendingRef.current = false;

    // set both ref + state
    isDetectingRef.current = true;
    setDetecting(true);

    // 🔹 reset for a fresh run: clear previous attendance and processed flag
    setHasProcessedFrame(false);
    setLatestImage(null);
    setIdentifiedUsers([]);
    setAttendance([]);

    const captureAndSend = () => {
      if (!isDetectingRef.current || isSendingRef.current) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas) return;
      if (video.readyState !== HTMLVideoElement.HAVE_ENOUGH_DATA) return;

      const ctx = canvas.getContext("2d");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      canvas.toBlob(
        async (blob) => {
          if (!blob || !isDetectingRef.current) return;

          isSendingRef.current = true;
          const controller = new AbortController();
          latestRequestControllerRef.current = controller;

          try {
            const formData = new FormData();
            formData.append("file", blob, "frame.jpg");
            formData.append("section", section);

            const res = await fetch(`${backendURI}/detect_and_recognize/`, {
              method: "POST",
              body: formData,
              signal: controller.signal,
            });

            if (!isDetectingRef.current) return;
            if (!res.ok) return;

            let data = null;
            const contentType = res.headers.get("content-type") || "";
            if (contentType.includes("application/json")) {
              data = await res.json();
            } else {
              const txt = await res.text();
              try {
                data = JSON.parse(txt);
              } catch {
                data = { image_base64: txt };
              }
            }

            const imageCandidates = [
              data?.image_base64,
              data?.image,
              data?.processed_image,
              data?.frame,
              data?.processed_frame,
            ];
            const firstImage = imageCandidates.find((v) => typeof v === "string" && v.length > 0);
            if (firstImage) {
              const imageValue = firstImage.startsWith("data:")
                ? firstImage
                : `data:image/jpeg;base64,${firstImage}`;
              setLatestImage(imageValue);
            }

            // 🔹 Normalize backend identified results into objects {id, name, confidence?}
            const rawIdentified =
              Array.isArray(data?.identified_names) ? data.identified_names :
              Array.isArray(data?.names) ? data.names : [];

            const normalized = (rawIdentified || []).map((it) => {
              if (!it) return null;
              // if object with id/name
              if (typeof it === "object") {
                return {
                  id: String(it.id ?? it._id ?? it.name ?? ""),
                  name: it.name ?? String(it.id ?? it._id ?? it.name ?? ""),
                  confidence: it.confidence,
                };
              }
              // if string
              return { id: String(it), name: String(it) };
            }).filter(Boolean);

            // 🔹 Merge unique by id into identifiedUsers
            if (normalized.length) {
              setIdentifiedUsers((prev) => {
                const map = new Map();
                // add previous
                (prev || []).forEach((p) => {
                  if (!p) return;
                  const key = String(p.id ?? p.name ?? "");
                  map.set(key, p);
                });
                // add new (overwrite by new)
                normalized.forEach((n) => {
                  const key = String(n.id ?? n.name ?? "");
                  map.set(key, n);
                });
                return Array.from(map.values());
              });
            }

            // After getting either image or names, mark processed
            if (firstImage || normalized.length) setHasProcessedFrame(true);
          } catch (err) {
            if (err.name !== "AbortError") {
              setErrorMessage("Error uploading frame to server.");
            }
          } finally {
            isSendingRef.current = false;
            if (latestRequestControllerRef.current === controller)
              latestRequestControllerRef.current = null;
          }
        },
        "image/jpeg",
        0.8
      );
    };

    // immediate capture + repeating
    captureAndSend();
    captureIntervalRef.current = setInterval(captureAndSend, 1500);
  };

  const handleSubmit = async () => {
    setErrorMessage("");
    setShowConfirmation(false);

    if (!section || !section.trim()) {
      setErrorMessage("Please select a section.");
      return;
    }

    if (isDetectingRef.current) {
      stopDetectionOnly();
      return;
    }

    setLoading(true);
    await startDetection();
    setLoading(false);
  };

  const handleStopDetection = () => {
    stopDetectionOnly();
    setLatestImage(null);
    // 🔹 keep identifiedUsers and attendance visible after stop (user requested)
    setShowConfirmation(false);
  };

  // 🔹 toggle attendance by id (safer)
  const toggleAttendance = (id) => {
    setAttendance((prev) => prev.map((rec) => (rec.id === id ? { ...rec, present: !rec.present } : rec)));
  };

  const submitAttendance = async () => {
    setErrorMessage("");
    setLoading(true);
    try {
      // 🔹 submit ids + present
      await fetch(`${backendURI}/submit_attendance/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section,
          attendance: attendance.map((a) => ({ id: a.id, present: !!a.present })),
        }),
      });
      setShowConfirmation(true);
    } catch {
      setErrorMessage("Failed to submit attendance.");
    } finally {
      setLoading(false);
    }
  };

  // fetch & normalize registered users when section changes
  useEffect(() => {
    if (!section) return;
    let mounted = true;
    fetch(`${backendURI}/get_registered_users/${section}`)
      .then((res) => res.json())
      .then((data) => {
        if (!mounted) return;
        const raw = data.registered_users || [];
        // 🔹 normalize to objects {id, name}
        const normalized = (raw || []).map((u) => {
          if (!u) return null;
          if (typeof u === "string") return { id: String(u), name: u };
          if (typeof u === "object") {
            const id = u.id ?? u._id ?? u.name ?? "";
            const name = u.name ?? u.full_name ?? String(id);
            return { id: String(id), name };
          }
          return { id: String(u), name: String(u) };
        }).filter(Boolean);
        setRegisteredUsers(normalized);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [section, backendURI]);

  // 🔹 Build attendance after we have at least one processed response.
  // NOTE: we use hasProcessedFrame (not requiring isDetectingRef) so attendance remains visible after stop.
  useEffect(() => {
    if (!hasProcessedFrame) return;
    if (registeredUsers.length) {
      const identifiedIdSet = new Set(identifiedUsers.map((u) => String(u.id)));
      // 🔹 IMPORTANT: strictly ID-based presence detection (no name fallback)
      setAttendance(
        registeredUsers.map((user) => ({
          id: String(user.id ?? ""),           // 🔹 ensure id is string (may be "")
          name: user.name,
          present: !!(user.id && identifiedIdSet.has(String(user.id))), // 🔹 ID-only
        }))
      );
    } else {
      setAttendance([]);
    }
  }, [registeredUsers, identifiedUsers, hasProcessedFrame]);

  const imageSrc = latestImage || null;

  return (
    <>
      <div className="border rounded-xl p-2 bg-gray-50 space-y-2">
        <video ref={videoRef} className="w-full rounded-md" autoPlay muted playsInline />
        <canvas ref={canvasRef} className="hidden" />
        <p className="text-xs text-gray-500">Click “Detect” to start capturing frames.</p>
      </div>

      {detecting ? (
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={handleStopDetection}
          className="w-full bg-red-600 text-white py-3 rounded-xl font-semibold shadow-md hover:bg-red-700 transition"
        >
          Stop Detection
        </motion.button>
      ) : (
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={handleSubmit}
          className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold shadow-md hover:bg-blue-700 transition"
          disabled={loading}
        >
          {loading ? "Processing..." : "Detect"}
        </motion.button>
      )}

      {imageSrc && (
        <div className="mt-6">
          <h3 className="text-lg font-bold mb-2">Live Results</h3>
          <img src={imageSrc} alt="Latest Frame" className="w-full rounded-md shadow" />
        </div>
      )}

      {/* show attendance if detection running or we already processed a frame */}
      {(detecting || hasProcessedFrame) && attendance.length > 0 && (
        <div className="mt-6">
          <h3 className="text-lg font-bold mb-2">Attendance Record</h3>
          <table className="table-auto w-full border-collapse border border-gray-300">
            <thead>
              <tr>
                <th className="border px-4 py-2">Name</th>
                <th className="border px-4 py-2">Present</th>
              </tr>
            </thead>
            <tbody>
              {attendance.map((record) => (
                <tr key={record.id}>
                  <td className="border px-4 py-2">{record.name}</td>
                  <td className="border px-4 py-2 text-center">
                    <input
                      type="checkbox"
                      checked={record.present}
                      onChange={() => toggleAttendance(record.id)} // 🔹 id-based toggle
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button
            onClick={submitAttendance}
            disabled={loading}
            className="mt-4 w-full bg-green-500 text-white py-2 rounded-md hover:bg-green-600"
          >
            {loading ? "Submitting..." : "Submit Attendance"}
          </button>
        </div>
      )}

      {showConfirmation && (
        <div className="mt-6 bg-green-100 p-4 rounded-md text-green-800">
          <h3 className="font-bold">Attendance Submitted!</h3>
          <p>Attendance has been successfully submitted for section {section}.</p>
        </div>
      )}
    </>
  );
}

export default WebcamDetection;
