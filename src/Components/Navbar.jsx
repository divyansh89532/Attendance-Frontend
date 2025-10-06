import React from "react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";

function Navbar() {
  const location = useLocation();

  const navItems = [
    { name: "Register", path: "/register" },
    { name: "Detect", path: "/detect" },
    { name: "Dashboard", path: "/dashboard" }, // ✅ Added Dashboard here
  ];

  return (
    <nav className="bg-white shadow-md px-6 py-4 sticky top-0 z-50">
      <div className="flex justify-between items-center max-w-6xl mx-auto">
        {/* Logo / Title */}
        <Link to="/" className="text-2xl font-extrabold text-blue-600">
          Vision Attendance
        </Link>

        {/* Nav Links */}
        <div className="relative flex space-x-4">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <div key={item.path} className="relative">
                <Link
                  to={item.path}
                  className={`relative px-4 py-2 text-sm font-semibold rounded-xl transition ${
                    isActive ? "text-white" : "text-gray-700 hover:text-blue-600"
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="navbar-active"
                      className="absolute inset-0 bg-blue-500 rounded-xl shadow-md"
                      transition={{
                        type: "spring",
                        stiffness: 250,
                        damping: 40,
                      }}
                    />
                  )}
                  <span className="relative z-10">{item.name}</span>
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
