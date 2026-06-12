"use client";

import { useEffect, useRef } from "react";
import { gantt } from "dhtmlx-gantt";
import "dhtmlx-gantt/codebase/dhtmlxgantt.css";

export interface GanttTask {
  id: string;
  name: string;
  start: string;
  end: string;
  status?: string;
}

const statusColors: Record<string, string> = {
  "In Progress": "#3b82f5",
  "New": "#bbc0c9",
  "Completed": "#0dba80",
  "Awaiting Review": "#f59e0c",
  "default": "#8b5cf6"
};

export default function DhtmlxGantt({ tasks }: { tasks: GanttTask[] }) {
  const ganttRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ganttRef.current) return;
  
    // ✅ Enable tooltip plugin
    gantt.plugins({
      tooltip: true
    });
  
    gantt.config.columns = [
      {
        name: "text",
        label: "Task Name",
        tree: true,
        width: "*",
        resize: true,
        template: function (task) {
          return `<div class="task-name-cell">${task.text}</div>`;
        }
      },
    ];
    gantt.config.scales = [
      { unit: "day", step: 1, format: "%d %M" },
      { unit: "day", step: 1, format: "%D" }
    ];
  
    gantt.templates.tooltip_text = function (start, end, task) {
      return `
        <div style="padding:10px;">
          <strong>${task.text}</strong><br/>
          ${start.toLocaleDateString()} - ${end.toLocaleDateString()}<br/>
          Status: ${task.status || "N/A"}
        </div>
      `;
    };

    gantt.templates.task_text = function () {
      return "";
    };

    gantt.config.readonly = true;
    gantt.config.drag_move = false;
    gantt.config.drag_resize = false;
    gantt.config.drag_progress = false;
    gantt.config.drag_links = false;
    gantt.config.details_on_dblclick = false;
    gantt.config.select_task = false;
    gantt.config.keyboard_navigation = false;

    gantt.config.row_height = 50;
    gantt.config.bar_height = 24;
    gantt.config.scale_height = 50;

    gantt.templates.task_class = function (start, end, task) {
      const status = task.status;
    
      const finalStatus = statusColors[status]
        ? status
        : "default";
    
      return (
        "status-" +
        finalStatus.replace(/\s+/g, "-").toLowerCase()
      );
    };
    
    gantt.templates.timeline_cell_class = function (task, date) {
      const day = date.getDay();
      if (day === 0 || day === 6) {
        return "weekend";
      }
      return "";
    };
  
    gantt.init(ganttRef.current);
  
    gantt.parse({
      data: tasks.map((t) => ({
        id: t.id,
        text: t.name,
        start_date: new Date(t.start),
        end_date: new Date(t.end),
        status: t.status,
      })),
    });
  
    return () => {
      gantt.clearAll();
    };
  }, [tasks]);

  return (
    <div>
      <style>
        {`
          /* Remove text in bars */
          .gantt_task_content {
            border-radius: 8px;
            height: 70% !important;
            margin-top: 6px;
          }

          /* Modern grid look */
          .gantt_grid_head_cell,
          .gantt_grid_data .gantt_cell {
            font-size: 14px;
          }

          .gantt_grid_scale {
            background: #f9fafb;
          }

          .gantt_task_line {
            border: none !important;
          }

          .gantt_task_content {
            border-radius: 8px;
            border: none !important;
          }

          .gantt_scale_line, .gantt_grid_scale {
            background: linear-gradient(to bottom, #3b82f6, #2563eb);
            border: none;
          }
          
          .gantt_scale_cell, .gantt_grid_head_cell {
            color: white;
            font-weight: 500;
            border-right: 1px solid rgba(255,255,255,0.15);
          }

          .task-name-cell {
            display: flex;
            align-items: center;
            height: 100%;
            line-height: 1.3;
            padding: 8px 10px;
            font-weight: 500;
          }
        
          ${Object.entries(statusColors)
            .map(([status, color]) => {
              const className =
                "status-" + status.replace(/\s+/g, "-").toLowerCase();
        
              return `
                .${className}.gantt_task_line {
                  background-color: ${color} !important;
                  border: none !important;
                  border-radius: 8px;
                }
              `;
            })
            .join("\n")}

          /* Wrap long titles */
          .gantt_grid_data .gantt_cell {
            white-space: normal !important;
            line-height: 1.3;
          }
          .weekend {
            background: repeating-linear-gradient(
              -45deg,
              #f3f4f6,
              #f3f4f6 6px,
              #e5e7eb 6px,
              #e5e7eb 12px
            );
          }
        `}
        </style>
      <div ref={ganttRef} style={{ width: "100%", height: "600px" }} />
    </div>
  );
}