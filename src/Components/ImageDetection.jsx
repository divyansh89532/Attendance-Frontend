import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Camera } from "lucide-react";
import axios from "axios";

function ImageDetection({ section, backendURI, setErrorMessage, setLoading, setShowConfirmation, loading, showConfirmation }) {
  const [files, setFiles] = useState([]);
  const [resultImages, setResultImages] = useState([]);
  const [identifiedUsers, setIdentifiedUsers] = useState([]);  // stores objects with id + name
  const [registeredUsers, setRegisteredUsers] = useState([]);
  const [attendance, setAttendance] = useState([]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setResultImages([]);
    setIdentifiedUsers([]);
    setRegisteredUsers([]);
    setAttendance([]);
    setShowConfirmation(false);

    if (!section.trim()) {
      setErrorMessage("Please select a section.");
      return;
    }

    if (!files || files.length === 0) {
      setErrorMessage("Please choose at least one image file.");
      return;
    }

    setLoading(true);
    try {
      const responses = [];
      const fileArray = Array.from(files);
      for (let file of fileArray) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("section", section);
        const response = await axios.post(`${backendURI}/detect_and_recognize/`, formData);
        responses.push(response.data);
      }
      const combinedImages = responses.flatMap((res) =>
        Array.isArray(res.image_base64) ? res.image_base64 : [res.image_base64]
      );
      setResultImages(combinedImages);

      const combinedNames = responses.flatMap((res) => res.identified_names || []);
      setIdentifiedUsers(combinedNames);

      const usersResp = await axios.get(`${backendURI}/get_registered_users/${section}`);
      setRegisteredUsers(usersResp.data.registered_users || []);
    } catch (err) {
      setErrorMessage(err.response?.data?.detail || "Error processing images.");
    } finally {
      setLoading(false);
    }
  };

  const toggleAttendance = (index) => {
    setAttendance((prev) => {
      const updated = [...prev];
      updated[index].present = !updated[index].present;
      return updated;
    });
  };

  const submitAttendance = async () => {
    setErrorMessage("");
    setLoading(true);
    try {
      await axios.post(`${backendURI}/submit_attendance/`, { 
        section,
        attendance : attendance.map((a) => ({
          id: a.id,
          present: a.present
        })), 
      });
      setShowConfirmation(true);
    } catch (err) {
      setErrorMessage(err.response?.data?.detail || "Failed to submit attendance.");
    } finally {
      setLoading(false);
    }
  };

  // Update attendance when identified ids(names) or registered users change
  useEffect(() => {
    if (registeredUsers.length) {
      setAttendance(
        registeredUsers.map((user) => ({
          id : user.id,
          name: user.name,
          present: identifiedUsers.some((u) => u.id === user.id), // match by ID
        }))
      );
    }
  }, [registeredUsers, identifiedUsers]);

  return (
    <>
      <div className="flex items-center border rounded-xl p-2 bg-gray-50">
        <Camera className="text-gray-400 mr-2" size={18} />
        <input type="file" multiple className="w-full text-sm" onChange={(e) => setFiles(e.target.files)} />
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
      {resultImages.length > 0 && (
        <div className="mt-6">
          <h3 className="text-lg font-bold mb-2">Processed Images</h3>
          <div className="grid gap-4">
            {resultImages.map((image, i) => (
              <img key={i} src={`data:image/jpeg;base64,${image}`} alt="" className="w-full rounded-md shadow" />
            ))}
          </div>
        </div>
      )}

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
              {attendance.map((record, i) => (
                <tr key={i}>
                  <td className="border px-4 py-2">{record.name}</td>
                  <td className="border px-4 py-2 text-center">
                    <input type="checkbox" checked={record.present} onChange={() => toggleAttendance(i)} />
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

export default ImageDetection;