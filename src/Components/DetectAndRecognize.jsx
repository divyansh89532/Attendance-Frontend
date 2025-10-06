import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Camera, Video, Monitor, ClipboardList } from "lucide-react";
import ImageDetection from "./ImageDetection";
import WebcamDetection from "./WebcamDetection";
import VideoDetection from "./VideoDetection";
import axios from "axios";

function DetectAndRecognize() {
  const [mode, setMode] = useState("image");
  const [section, setSection] = useState("");
  const [sections, setSections] = useState([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [loading, setLoading] = useState(false);

  const backendURI = "http://localhost:8000";

  useEffect(() => {
    async function fetchSections() {
      try {
        const response = await axios.get(`${backendURI}/get_sections/`);
        setSections(response.data.sections || []);
      } catch (err) {
        console.error("Error fetching sections:", err);
      }
    }
    fetchSections();
  }, []);

  const resetStates = () => {
    setErrorMessage("");
    setShowConfirmation(false);
  };

  return (
    <div className="w-full min-h-screen flex items-center justify-center bg-gray-100">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-6xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row"
      >
        {/* Left side */}
        <div className="hidden md:flex md:w-1/2 bg-gradient-to-br from-blue-300 to-blue-500 items-center justify-center p-8 text-white">
          <div className="text-center space-y-4">
            <ClipboardList size={60} className="mx-auto text-blue-100" />
            <h2 className="text-3xl font-bold">Smart Attendance</h2>
            <p className="text-blue-50">
              Upload images, use live webcam, or even a video. Our AI will recognize faces and record attendance automatically.
            </p>
          </div>
        </div>

        {/* Right side */}
        <div className="w-full md:w-1/2 p-8 overflow-y-auto">
          <h2 className="text-2xl font-bold text-gray-800 text-center mb-6">Detect & Recognize</h2>
          {errorMessage && <p className="text-red-600 bg-red-100 p-2 rounded-md mb-4">{errorMessage}</p>}

          <div className="space-y-4">
            {/* Mode */}
            <div className="flex items-center border rounded-xl p-2 bg-gray-50">
              <Monitor className="text-gray-400 mr-2" size={18} />
              <select className="w-full text-sm outline-none bg-transparent" value={mode} onChange={(e) => {setMode(e.target.value); resetStates();}}>
                <option value="image">Image</option>
                <option value="webcam">Webcam</option>
                <option value="video">Video</option>
              </select>
            </div>

            {/* Section */}
            <div className="flex items-center border rounded-xl p-2 bg-gray-50">
              <ClipboardList className="text-gray-400 mr-2" size={18} />
              <select className="w-full text-sm outline-none bg-transparent" value={section} onChange={(e) => setSection(e.target.value)} required>
                <option value="">-- Select a Gate --</option>
                {sections.map((sec) => (
                  <option key={sec} value={sec}>{sec}</option>
                ))}
              </select>
            </div>

            {/* Render the appropriate component based on mode */}
            {mode === "image" && (
              <ImageDetection 
                section={section}
                backendURI={backendURI}
                setErrorMessage={setErrorMessage}
                setLoading={setLoading}
                setShowConfirmation={setShowConfirmation}
                loading={loading}
                showConfirmation={showConfirmation}
              />
            )}
            
            {mode === "webcam" && (
              <WebcamDetection 
                section={section}
                backendURI={backendURI}
                setErrorMessage={setErrorMessage}
                setLoading={setLoading}
                setShowConfirmation={setShowConfirmation}
                loading={loading}
                showConfirmation={showConfirmation}
              />
            )}
            
            {mode === "video" && (
              <VideoDetection 
                section={section}
                backendURI={backendURI}
                setErrorMessage={setErrorMessage}
                setLoading={setLoading}
                setShowConfirmation={setShowConfirmation}
                loading={loading}
                showConfirmation={showConfirmation}
              />
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default DetectAndRecognize;