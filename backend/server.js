require("dotenv").config();
const express = require("express");
const axios = require("axios");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 5000;


async function sugarGet(url, token, params = {}) {
  return await axios.get(
    `${process.env.SUGAR_URL}${url}`,
    {
      headers: {
        Authorization: `Bearer ${token}`
      },
      params
    }
  );
}

function getToken(req, res) {
  const auth = req.headers.authorization;

  if (!auth) {
    res.status(401).json({
      error: "Unauthorized"
    });

    return null;
  }

  return auth.replace("Bearer ", "");
}

function handleSugarError(err, res, message) {
  if (err.response?.status === 401) {
    return res.status(401).json({
      error: "Token expired or invalid"
    });
  }

  console.error(err.response?.data || err.message);

  return res.status(500).json({
    error: message
  });
}

app.post("/api/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    const response = await axios.post(
      `${process.env.SUGAR_URL}/rest/v11/oauth2/token`,
      {
        grant_type: "password",
        username,
        password,
        client_id: "sugar",
        platform: "base"
      }
    );

    res.json({
      access_token: response.data.access_token,
      refresh_token: response.data.refresh_token
    });

  } catch (err) {
    res.status(401).json({
      error: "Invalid credentials"
    });
  }
});

// 📊 Get Tasks from Sugar
app.get("/api/tasks", async (req, res) => {
  try {
    const token = getToken(req, res);

    if (!token) return;

    const response = await sugarGet("/rest/v11/Tasks", token);

    const tasks = response.data.records.map(task => ({
      id: task.id,
      name: task.name,
      start: task.date_start,
      end: task.date_due,
      progress: task.percent_complete || 0
    }));

    res.json(tasks);
  } catch (err) {
    return handleSugarError(
      err,
      res,
      "Failed to fetch tasks"
    );
  }
});

app.get("/api/business-units", async (req, res) => {
  try {
    const token = getToken(req, res);

    if (!token) return;

    const response = await sugarGet(
	  "/rest/v11/eit_Projects/enum/pi_business_unit_c", token
	);

    // response.data is an object, not records array
    const units = Object.entries(response.data)
      .filter(([key]) => key !== "") // remove empty option
      .map(([key, label]) => ({
        value: key,
        label: label
      }));

    res.json(units);
  } catch (err) {
    return handleSugarError(
      err,
      res,
      "Failed to fetch Business Units"
    );
  }
});

app.get("/api/projects", async (req, res) => {
  try {
    const token = getToken(req, res);

    if (!token) return;

    const { businessUnit } = req.query;

    const response = await sugarGet(
	  "/rest/v11/eit_Projects", token,
	  {
		filter: [
		  {
			pi_business_unit_c: businessUnit,
			display_ganttchart_c: 1,
			status: {
			  $not_equals: "completed"
			}
		  }
		],
		fields: "id,name,status"
	  }
	);

    res.json(response.data.records);
  } catch (err) {
    return handleSugarError(
      err,
      res,
      "Failed to fetch Project Tasks"
    );
  }
});

app.get("/api/project-tasks", async (req, res) => {
  try {
    const token = getToken(req, res);

    if (!token) return;

    const { projectId } = req.query;

    const response = await sugarGet(
	  "/rest/v11/eit_ProjectItems", token,
	  {
		filter: [
		  {
			eit_project_name: projectId
		  }
		],
		fields: "id,name,date_start,date_end,pi_irm_date_due_c,status,date_entered"
	  }
	);

    const tasks = response.data.records.map(task => ({
      id: task.id,
      name: task.name,
      start: task.date_start || task.date_entered,
      end: task.date_end || task.pi_irm_date_due_c,
      status: task.status
    })).sort((a, b) => new Date(a.start) - new Date(b.start));

    res.json(tasks);
  } catch (err) {
    console.error(err.response?.data || err.message);
    res.status(500).json({ error: "Failed to fetch Project Tasks" });
  }
});


app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});