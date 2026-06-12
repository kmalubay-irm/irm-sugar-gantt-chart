"use client";

import { useState } from "react";
import axios from "axios";

interface Props {
  onLoginSuccess: (token: string) => void;
}

export default function LoginModal({ onLoginSuccess }: Props) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const login = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await axios.post(
        "http://localhost:5000/api/login",
        {
          username,
          password,
        }
      );

      const token = res.data.access_token;

        if (!token) {
        throw new Error("No access token returned");
        }

        localStorage.setItem("sugar_token", token);

        onLoginSuccess(token);
    } catch {
      setError("Invalid username or password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl p-6 w-[400px]">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">
          Sugar Login
        </h2>

        <input
          className="border rounded p-2 w-full mb-3 text-gray-700 placeholder:text-gray-400"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />

        <input
          className="border rounded p-2 w-full mb-3 text-gray-700 placeholder:text-gray-400"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && (
          <div className="text-red-500 text-sm mb-3">
            {error}
          </div>
        )}

        <button
          onClick={login}
          disabled={loading}
          className="bg-blue-600 text-white rounded px-4 py-2 w-full"
        >
          {loading ? "Logging in..." : "Login"}
        </button>
      </div>
    </div>
  );
}