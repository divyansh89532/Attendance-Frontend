import { useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import { User, Phone, Mail, IdCard, Camera, MapPin } from "lucide-react";

function RegisterPerson() {
  const [file, setFile] = useState(null);
  const [label, setLabel] = useState("");
  const [contact, setContact] = useState("");
  const [section, setSection] = useState("");
  const [email, setEmail] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const backendURI = "http://localhost:8000";

  const validateInputs = () => {
    const phoneRegex = /^[6-9]\d{9}$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!file) return "Please upload an image.";
    if (!label.trim()) return "Name is required.";
    if (!contact.trim() || !phoneRegex.test(contact)) {
      return "Please enter a valid 10-digit mobile number starting with 6–9.";
    }
    if (!section.trim()) return "Gate is required.";
    if (!email.trim() || !emailRegex.test(email)) {
      return "Please enter a valid email address.";
    }
    if (!rollNumber.trim()) {
      return "Please enter a valid Employee ID.";
    }
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setErrorMessage("");
    setLoading(true);

    const validationError = validateInputs();
    if (validationError) {
      setErrorMessage(validationError);
      setLoading(false);
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("label", label);
    formData.append("Contact", contact);
    formData.append("section", section);
    formData.append("email", email);
    formData.append("rollNumber", rollNumber);

    try {
      const response = await axios.post(`${backendURI}/register_person/`, formData);
      setMessage(response.data.message || "Person registered successfully!");
    } catch (error) {
      if (error.response) {
        setErrorMessage(error.response.data.detail || "Failed to register person.");
      } else if (error.request) {
        setErrorMessage("No response from server. Please try again later.");
      } else {
        setErrorMessage("An unexpected error occurred.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full h-[89vh] flex items-center justify-center overflow-hidden bg-gray-100">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-5xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row h-auto max-h-full"
      >
        {/* Left Section */}
        <div className="hidden md:flex md:w-1/2 bg-gradient-to-br from-blue-300 to-blue-500 items-center justify-center p-8 text-white">
          <div className="text-center space-y-4">
            <Camera size={60} className="mx-auto text-blue-100" />
            <h2 className="text-3xl font-bold">Register with Ease</h2>
            <p className="text-blue-50">
              Upload your photo and details once. Our AI-powered system will
              recognize you instantly at the gate.
            </p>
          </div>
        </div>

        {/* Right Section */}
        <div className="w-full md:w-1/2 p-8 flex flex-col justify-center">
          <h2 className="text-2xl font-bold text-gray-800 text-center mb-6">
            Register Person
          </h2>

          {errorMessage && (
            <p className="text-red-600 bg-red-100 p-2 rounded-md text-sm mb-4">
              {errorMessage}
            </p>
          )}
          {message && (
            <p className="text-green-600 bg-green-100 p-2 rounded-md text-sm mb-4">
              {message}
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex items-center border rounded-xl p-2 bg-gray-50">
              <Camera className="text-gray-400 mr-2" size={18} />
              <input
                type="file"
                className="w-full text-sm text-gray-700"
                onChange={(e) => setFile(e.target.files[0])}
                required
              />
            </div>

            <div className="flex items-center border rounded-xl p-2 bg-gray-50">
              <User className="text-gray-400 mr-2" size={18} />
              <input
                type="text"
                placeholder="Full Name"
                className="w-full text-sm outline-none bg-transparent"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                required
              />
            </div>

            <div className="flex items-center border rounded-xl p-2 bg-gray-50">
              <Phone className="text-gray-400 mr-2" size={18} />
              <input
                type="text"
                placeholder="Mobile Number"
                className="w-full text-sm outline-none bg-transparent"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                required
              />
            </div>

            <div className="flex items-center border rounded-xl p-2 bg-gray-50">
              <MapPin className="text-gray-400 mr-2" size={18} />
              <input
                type="text"
                placeholder="Gate"
                className="w-full text-sm outline-none bg-transparent"
                value={section}
                onChange={(e) => setSection(e.target.value)}
                required
              />
            </div>

            <div className="flex items-center border rounded-xl p-2 bg-gray-50">
              <Mail className="text-gray-400 mr-2" size={18} />
              <input
                type="email"
                placeholder="Email"
                className="w-full text-sm outline-none bg-transparent"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="flex items-center border rounded-xl p-2 bg-gray-50">
              <IdCard className="text-gray-400 mr-2" size={18} />
              <input
                type="text"
                placeholder="Employee ID"
                className="w-full text-sm outline-none bg-transparent"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                required
              />
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold shadow-md hover:bg-blue-700 transition"
              disabled={loading}
            >
              {loading ? "Registering..." : "Register"}
            </motion.button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

export default RegisterPerson;

