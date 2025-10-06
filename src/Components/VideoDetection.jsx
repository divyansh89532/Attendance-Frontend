import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Video } from "lucide-react";

function VideoDetection({
  section,
  backendURI,
  setErrorMessage,
  setLoading,
  setShowConfirmation,
  loading,
  showConfirmation,
}) {
  const [videoFile, setVideoFile] = useState(null);
  const [processedVideoUrl, setProcessedVideoUrl] = useState(null);
  const [videoThumbnail, setVideoThumbnail] = useState(null);

  // 🔹 store identified items as user objects: { id, name, confidence? }
  const [videoIdentifiedUsers, setVideoIdentifiedUsers] = useState([]);

  // 🔹 registeredUsers normalized to objects { id, name }
  const [registeredUsers, setRegisteredUsers] = useState([]);

  // attendance items: { id, name, present }
  const [attendance, setAttendance] = useState([]);

  // -----------------
  // submit / detect
  // -----------------
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setProcessedVideoUrl(null);
    setVideoThumbnail(null);

    // 🔹 reset identified users + registered + attendance before new run
    setVideoIdentifiedUsers([]);
    setRegisteredUsers([]);
    setAttendance([]);
    setShowConfirmation(false);

    if (!section || !section.trim()) {
      setErrorMessage("Please select a section.");
      return;
    }
    if (!videoFile) {
      setErrorMessage("Please choose a video file to upload.");
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", videoFile);
      formData.append("section", section);

      const response = await fetch(`${backendURI}/detect_and_recognize_video/`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Failed to process video");
      }

      const data = await response.json();
      // console.log("VIDEO RESPONSE", data);

      setProcessedVideoUrl(data.video_blob_url || null);
      setVideoThumbnail(data.thumbnail_base64 || null);

      // 🔹 Accept whichever key backend sends:
      //    identified_persons (your current response), identified_names, identified_users, etc.
      const rawIdentified =
        data.identified_persons ||
        data.identified_names ||
        data.identified_users ||
        [];

      // 🔹 Normalize each identified entry into { id, name, confidence? }
      const normalizedIdentified = (rawIdentified || [])
        .map((it) => {
          if (!it) return null;
          if (typeof it === "object") {
            // prefer id or _id; fallback to name as id only if nothing else (string)
            const id = it.id ?? it._id ?? it.name ?? "";
            const name = it.name ?? it.full_name ?? String(id);
            return { id: String(id), name: String(name), confidence: it.confidence };
          }
          // if backend returned just a string
          return { id: String(it), name: String(it) };
        })
        .filter(Boolean);

      setVideoIdentifiedUsers(normalizedIdentified); // 🔹 set normalized objects

      // 🔹 fetch and normalize registered users to {id, name}
      const usersResp = await fetch(`${backendURI}/get_registered_users/${section}`);
      if (!usersResp.ok) {
        // still continue: registered users not available
        setRegisteredUsers([]);
      } else {
        const usersData = await usersResp.json();
        const rawUsers = usersData.registered_users || [];

        const normalizedRegistered = (rawUsers || [])
          .map((u) => {
            if (!u) return null;
            if (typeof u === "string") {
              // if your backend only returns names as strings, then ID-based matching will fail.
              // We still normalize to use that string as both id & name (best-effort).
              return { id: String(u), name: u };
            }
            if (typeof u === "object") {
              const id = u.id ?? u._id ?? u._id_str ?? u.name ?? "";
              const name = u.name ?? u.full_name ?? String(id);
              return { id: String(id), name: String(name) };
            }
            return { id: String(u), name: String(u) };
          })
          .filter(Boolean);

        setRegisteredUsers(normalizedRegistered);
      }
    } catch (err) {
      setErrorMessage(err.message || "Error processing video.");
    } finally {
      setLoading(false);
    }
  };

  // -----------------
  // attendance actions
  // -----------------
  // 🔹 toggle by id (stable, not index)
  const toggleAttendance = (id) => {
    setAttendance((prev) => prev.map((rec) => (rec.id === id ? { ...rec, present: !rec.present } : rec)));
  };

  const submitAttendance = async () => {
    setErrorMessage("");
    setLoading(true);
    try {
      // 🔹 POST payload uses ids as required by backend
      await fetch(`${backendURI}/submit_attendance/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section,
          attendance: attendance.map((a) => ({ id: a.id, present: !!a.present })),
        }),
      });
      setShowConfirmation(true);
    } catch (err) {
      setErrorMessage("Failed to submit attendance.");
    } finally {
      setLoading(false);
    }
  };

  // -----------------
  // Build attendance when either registered users or identified users change
  // -----------------
  useEffect(() => {
    if (!registeredUsers || registeredUsers.length === 0) {
      setAttendance([]);
      return;
    }

    // 🔹 Build set of identified IDs
    const identifiedIds = new Set(videoIdentifiedUsers.map((u) => String(u.id)));

    // 🔹 Strict ID matching: present = true only if registered user id is in identifiedIds
    const newAttendance = registeredUsers.map((user) => {
      const uid = String(user.id ?? "");
      return {
        id: uid,
        name: String(user.name ?? uid),
        present: uid ? identifiedIds.has(uid) : false, // ID-only
      };
    });

    setAttendance(newAttendance);
  }, [registeredUsers, videoIdentifiedUsers]);

  // -----------------
  // UI
  // -----------------
  return (
    <>
      <div className="flex items-center border rounded-xl p-2 bg-gray-50">
        <Video className="text-gray-400 mr-2" size={18} />
        <input
          type="file"
          accept="video/*"
          className="w-full text-sm"
          onChange={(e) => setVideoFile(e.target.files && e.target.files[0])}
        />
      </div>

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

      {/* Results */}
      {(videoThumbnail || processedVideoUrl || videoIdentifiedUsers.length > 0) && (
        <div className="mt-6">
          <h3 className="text-lg font-bold mb-2">Video Results</h3>
          {videoThumbnail && (
            <img src={`data:image/jpeg;base64,${videoThumbnail}`} alt="Thumbnail" className="w-full rounded-md shadow mb-3" />
          )}
          {processedVideoUrl && (
            <p className="mb-2">
              <a href={processedVideoUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">Open processed video</a>
            </p>
          )}
        </div>
      )}

      {/* Attendance table (shows only when there are registered users) */}
      {attendance.length > 0 && (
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
                    <input type="checkbox" checked={record.present} onChange={() => toggleAttendance(record.id)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <button onClick={submitAttendance} disabled={loading} className="mt-4 w-full bg-green-500 text-white py-2 rounded-md hover:bg-green-600">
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

export default VideoDetection;
