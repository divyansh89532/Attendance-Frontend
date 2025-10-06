import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

function HomePage() {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6">
      {/* Hero Section */}
      <motion.h1
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-4xl md:text-5xl font-extrabold text-gray-800 mb-4"
      >
        Vision Attendance System
      </motion.h1>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3, duration: 0.6 }}
        className="text-lg md:text-xl text-gray-600 max-w-2xl mb-8"
      >
        A modern AI-powered attendance system using facial recognition.  
        Register once and seamlessly mark your presence with just a glance.
      </motion.p>

      {/* CTA Buttons */}
      <div className="flex space-x-6">
        <Link
          to="/register"
          className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-2xl shadow-md transition"
        >
          Register Now
        </Link>
        <Link
          to="/detect"
          className="px-6 py-3 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold rounded-2xl shadow-md transition"
        >
          Mark Attendance
        </Link>
      </div>

      {/* Features Section */}
      <div className="grid md:grid-cols-3 gap-6 mt-16 max-w-4xl">
        <div className="p-6 bg-white rounded-2xl shadow-md">
          <h3 className="text-xl font-bold mb-2 text-blue-600">Easy Registration</h3>
          <p className="text-gray-600">
            Register your face in seconds accurately.
          </p>
        </div>
        <div className="p-6 bg-white rounded-2xl shadow-md">
          <h3 className="text-xl font-bold mb-2 text-blue-600">AI Recognition</h3>
          <p className="text-gray-600">
            Cutting-edge AI ensures fast and reliable attendance marking.
          </p>
        </div>
        <div className="p-6 bg-white rounded-2xl shadow-md">
          <h3 className="text-xl font-bold mb-2 text-blue-600">Secure & Reliable</h3>
          <p className="text-gray-600">
            Your data is safe, and attendance is tracked accurately every time.
          </p>
        </div>
      </div>
    </div>
  );
}

export default HomePage;
