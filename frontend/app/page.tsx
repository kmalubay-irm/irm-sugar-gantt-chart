"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import CustomGantt, { GanttTask }  from "@/components/CustomGantt";
import LoginModal from "@/components/LoginModal";

function getStatusClass(status: string): string {
  switch (status) {
    case "In Progress":
      return "task-progress";
    case "New":
      return "task-new";
    case "Completed":
      return "task-completed";
    default:
      return "task-default";
  }
}

const Spinner = () => (
  <div className="flex justify-center items-center py-4">
    <div className="h-6 w-6 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
  </div>
);

const LegendItem = ({ color, label }: { color: string; label: string }) => (
  <div className="flex items-center gap-2">
    <span
      className="w-4 h-4 rounded"
      style={{ backgroundColor: color }}
    />
    <span className="text-gray-700">{label}</span>
  </div>
);

export default function Home() {
  // Mounted flag to prevent hydration mismatch
  const [mounted, setMounted] = useState(false);

  const [businessUnits, setBusinessUnits] = useState<
    { value: string; label: string }[]
  >([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [selectedBU, setSelectedBU] = useState("");
  const [selectedProject, setSelectedProject] = useState("");
  const [tasks, setTasks] = useState<GanttTask[]>([]);

  const [loadingBU, setLoadingBU] = useState(false);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [loadingTasks, setLoadingTasks] = useState(false);

  const [token, setToken] = useState<string | null>(null);
  const [showLogin, setShowLogin] = useState(false);

  // Set mounted true on client
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const savedToken = localStorage.getItem("sugar_token");

    if (savedToken) {
      setToken(savedToken);
    } else {
      setShowLogin(true);
    }
  }, []);

  useEffect(() => {
    if (!token) return;

    axios.defaults.headers.common.Authorization =
      `Bearer ${token}`;
  }, [token]);

  useEffect(() => {
  const interceptor = axios.interceptors.response.use(
    response => response,
    err => {

      if (err.response?.status === 401) {

        localStorage.removeItem("sugar_token");

        delete axios.defaults.headers.common.Authorization;

        setToken(null);
        setShowLogin(true);
      }

      return Promise.reject(err);
    }
  );

  return () => {
    axios.interceptors.response.eject(interceptor);
  };
}, []);

  useEffect(() => {
    const interceptor =
      axios.interceptors.response.use(
        response => response,
        error => {

          if (error.response?.status === 401) {

            localStorage.removeItem("sugar_token");

            setToken(null);

            setShowLogin(true);
          }

          return Promise.reject(error);
        }
      );

    return () =>
      axios.interceptors.response.eject(interceptor);

  }, []);
  // Load Business Units
  useEffect(() => {
    if (!token) return;

    setLoadingBU(true);

    axios
      .get("http://localhost:5000/api/business-units")
      .then(res => setBusinessUnits(res.data))
      .finally(() => setLoadingBU(false));
  }, [token]);

  // Load Projects when BU changes
  useEffect(() => {
    if (!token) return;
    if (!selectedBU) return;
    setLoadingProjects(true);
    setSelectedProject("");
    setTasks([]);

    axios.get("http://localhost:5000/api/projects", {
      params: { businessUnit: selectedBU }
    })
      .then(res => setProjects(res.data))
      .finally(() => setLoadingProjects(false));
  }, [selectedBU, token]);

  // Load Project Tasks
  useEffect(() => {
    if (!token) return;
    if (!selectedProject) return;
    setLoadingTasks(true);

    axios.get("http://localhost:5000/api/project-tasks", {
      params: { projectId: selectedProject }
    })
      .then(res => {
        const formatted: GanttTask[] = res.data.map((task: any) => ({
          id: task.id,
          name: task.name,
          start: task.start,
          end: task.end,
          progress: 0,
          status: task.status
        }));
        setTasks(formatted);
      })
      .finally(() => setLoadingTasks(false));
  }, [selectedProject, token]);

  return (
    <>
    {showLogin && (
      <LoginModal
        onLoginSuccess={(newToken) => {
          setToken(newToken);
          setShowLogin(false);
        }}
      />
    )}
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-7xl mx-auto space-y-8">

        {/* Header */}
        <h1 className="text-3xl font-semibold text-gray-800">
          Project Timeline
        </h1>

        {/* Top Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* LEFT: Filters */}
          <div className="lg:col-span-2 space-y-6">

            {/* Business Unit */}
            <div className="flex items-center gap-6">
              <label className="w-48 text-lg font-medium text-gray-700">
                Select Business Unit
              </label>

              <div className="relative w-full max-w-md">
                {mounted && (
                  <select
                    value={selectedBU}
                    onChange={(e) => setSelectedBU(e.target.value)}
                    disabled={loadingBU}
                    className="w-full appearance-none rounded-lg bg-gray-200 border border-gray-300 px-4 py-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
                  >
                    <option value="">Select Business Unit</option>
                    {businessUnits.map((bu) => (
                      <option key={bu.value} value={bu.value}>
                        {bu.label}
                      </option>
                    ))}
                  </select>
                )}

                <div className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-gray-600">
                  ▼
                </div>
              </div>
            </div>

            {/* Project */}
            <div className="flex items-center gap-6">
              <label className="w-48 text-lg font-medium text-gray-700">
                Select Project
              </label>

              <div className="relative w-full max-w-md">
                {mounted && (
                  <select
                    value={selectedProject}
                    onChange={(e) => setSelectedProject(e.target.value)}
                    disabled={!selectedBU || loadingProjects}
                    className="w-full appearance-none rounded-lg bg-gray-200 border border-gray-300 px-4 py-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
                  >
                    <option value="">
                      {loadingProjects ? "Loading projects..." : "Select Project"}
                    </option>

                    {!loadingProjects &&
                      projects.map((project) => (
                        <option key={project.id} value={project.name}>
                          {project.name}
                        </option>
                      ))}
                  </select>
                )}

                <div className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-gray-600">
                  ▼
                </div>
              </div>
            </div>

          </div>

          {/* RIGHT: Task Legend */}
          <div className="bg-gray-200 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              Task Legend
            </h3>

            <div className="grid grid-cols-2 gap-y-3 text-sm">
              <LegendItem color="#bbc0c9" label="New" />
              <LegendItem color="#3b82f5" label="In Progress" />
              <LegendItem color="#f59e0c" label="Awaiting Review" />
              <LegendItem color="#0dba80" label="Completed" />
              <LegendItem color="#8b5cf6" label="Others" />
            </div>
          </div>

        </div>

        {/* Gantt Section */}
        <div className="bg-white rounded-2xl shadow p-6">
          {loadingTasks ? (
            <Spinner />
          ) : tasks.length > 0 ? (
            <div className="overflow-x-auto">
              <div className="min-w-[1200px]">
                <CustomGantt tasks={tasks} />
              </div>
            </div>
          ) : (
            <div className="text-gray-400 text-center py-8">
              Select a project to display the Gantt chart
            </div>
          )}
        </div>

      </div>
    </main>
    </>
  );
}