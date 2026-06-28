import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import nodemailer from "nodemailer";

dotenv.config();

// Lazy initialization function to avoid crashing on start if GEMINI_API_KEY is missing
let aiInstance: GoogleGenAI | null = null;

function getGeminiClient() {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is missing. Please add it via the Secrets panel in AI Studio.");
    }
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route for generating the microscopic deadline execution plan
  app.post("/api/generate-plan", async (req, res) => {
    try {
      const { title, deadline, currentTime, context } = req.body;

      if (!title || !deadline || !currentTime) {
        return res.status(400).json({ error: "Missing required fields: title, deadline, and currentTime are required." });
      }

      // Check if API key is present
      if (!process.env.GEMINI_API_KEY) {
        return res.status(400).json({
          error: "GEMINI_API_KEY is not configured in the Secrets panel. Please configure it to generate plans."
        });
      }

      const client = getGeminiClient();

      const prompt = `
        You are the core engine of "The Ultimate Last-Minute Solution," an elite AI productivity companion. 
        Your job is to build an actionable, microscopic execution plan to beat high-stakes deadlines.

        TASK DETAILS:
        - Deadline Title: "${title}"
        - Deadline Due Time: ${deadline}
        - Current Time: ${currentTime}
        - User Context/Constraints: "${context || "None provided"}"

        INSTRUCTIONS:
        1. Evaluate how much time is remaining between the Current Time (${currentTime}) and the Deadline (${deadline}).
        2. Assign an urgency score from 1-10 (10 being immediate/insane panic, 1 being plenty of time).
        3. Break down the remaining time into realistic, microscopic, time-blocked action steps.
        4. Every step MUST have an absolute start time ("suggested_time_block") in "YYYY-MM-DD HH:MM" format.
        5. For digital actions or heavy cognitive tasks, design a "proactive_asset" (e.g. an outline, email template, starter draft, bullet points, specific checklist) that removes all activation energy so the user can start instantly.
        6. Return a comprehensive calendar recommendation summary.
      `;

      // Define candidates for model fallback order in case of high demand (503) or rate limits (429)
      const modelCandidates = ["gemini-2.5-flash", "gemini-1.5-flash"];
      let lastError: any = null;
      let planData: any = null;

      const schemaConfig = {
        type: Type.OBJECT,
        properties: {
          urgency_score: {
            type: Type.INTEGER,
            description: "Urgency rating from 1 to 10 based on remaining time and complexity."
          },
          analysis: {
            type: Type.STRING,
            description: "A sharp, highly tactical, realistic analysis of the situation, showing empathy and identifying the core bottleneck."
          },
          execution_plan: {
            type: Type.ARRAY,
            description: "Microscopic steps leading up to the deadline.",
            items: {
              type: Type.OBJECT,
              properties: {
                step_number: { type: Type.INTEGER },
                action_title: { type: Type.STRING, description: "Highly actionable title." },
                duration_minutes: { type: Type.INTEGER, description: "Duration in minutes." },
                suggested_time_block: { type: Type.STRING, description: "YYYY-MM-DD HH:MM format when this block should start." },
                proactive_asset: { type: Type.STRING, description: "A pre-drafted email, templates, bullet points, outline, or precise low-friction strategy to kickstart the step." }
              },
              required: ["step_number", "action_title", "duration_minutes", "suggested_time_block", "proactive_asset"]
            }
          },
          calendar_recommendation: {
            type: Type.STRING,
            description: "A clear, actionable sentence of where to book this on the calendar."
          }
        },
        required: ["urgency_score", "analysis", "execution_plan", "calendar_recommendation"]
      };

      // Helper function to sleep
      const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

      // Attempt models sequentially with automatic retries per model
      for (const modelName of modelCandidates) {
        let attempts = 2; // 2 attempts per candidate
        for (let i = 0; i < attempts; i++) {
          try {
            console.log(`Attempting generation with model: ${modelName} (Attempt ${i + 1}/${attempts})`);
            const response = await client.models.generateContent({
              model: modelName,
              contents: prompt,
              config: {
                responseMimeType: "application/json",
                responseSchema: schemaConfig
              }
            });

            const responseText = response.text;
            if (responseText) {
              planData = JSON.parse(responseText);
              break; // Success! Break out of attempts loop
            }
          } catch (err: any) {
            lastError = err;
            console.warn(`Attempt failed with model ${modelName} on attempt ${i + 1}: ${err?.message || err}`);
            
            // If it's the last attempt of the last model, don't sleep
            if (modelName === modelCandidates[modelCandidates.length - 1] && i === attempts - 1) {
              break;
            }
            // Exponential backoff wait
            const backoffTime = (i + 1) * 1500;
            console.log(`Waiting ${backoffTime}ms before retrying...`);
            await sleep(backoffTime);
          }
        }
        
        if (planData) {
          break; // Success! Break out of model candidates loop
        }
      }

      if (!planData) {
        throw lastError || new Error("All model fallback attempts failed.");
      }

      return res.json(planData);

    } catch (error: any) {
      console.error("API Error:", error);
      return res.status(500).json({
        error: error?.message || "An unexpected error occurred while generating the plan."
      });
    }
  });

  // API Route for Proactive Intervention Module (roadblock solver)
  app.post("/api/unblock", async (req, res) => {
    try {
      const { roadblock } = req.body;

      if (!roadblock) {
        return res.status(400).json({ error: "Missing required field: roadblock." });
      }

      // Check if API key is present
      if (!process.env.GEMINI_API_KEY) {
        return res.status(400).json({
          error: "GEMINI_API_KEY is not configured in the Secrets panel. Please configure it to unblock roadblocks."
        });
      }

      const client = getGeminiClient();

      const prompt = `
        You are the Proactive Intervention Module of "The Ultimate Last-Minute Solution".
        Your objective is to remove operational friction for a busy user who is up against a deadline.

        USER'S CURRENT ROADBLOCK:
        "${roadblock}"

        INSTRUCTIONS:
        1. Analyze the user's roadblock.
        2. Generate an immediate, high-value, practical asset (such as an email draft, a synthesized document outline, a quick script, or a prioritization decision matrix) that they can copy-paste and use instantly to unblock themselves.
        3. Maintain a motivating, concise, and incredibly supportive peer-like tone.
        4. No fluff. Just utility.
        5. Return the response in clean Markdown formatting. Include some friendly, motivating peer words first, then a clear section with the copy-pasteable asset.
      `;

      const modelCandidates = ["gemini-2.5-flash", "gemini-1.5-flash"];
      let lastError: any = null;
      let resultData: any = null;

      const schemaConfig = {
        type: Type.OBJECT,
        properties: {
          asset: {
            type: Type.STRING,
            description: "Motivating advice followed by the high-value practical asset (e.g. email, outline, script, checklist) formatted beautifully."
          }
        },
        required: ["asset"]
      };

      const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

      for (const modelName of modelCandidates) {
        let attempts = 2;
        for (let i = 0; i < attempts; i++) {
          try {
            console.log(`[Unblock] Attempting generation with model: ${modelName} (Attempt ${i + 1}/${attempts})`);
            const response = await client.models.generateContent({
              model: modelName,
              contents: prompt,
              config: {
                responseMimeType: "application/json",
                responseSchema: schemaConfig
              }
            });

            const responseText = response.text;
            if (responseText) {
              resultData = JSON.parse(responseText);
              break;
            }
          } catch (err: any) {
            lastError = err;
            console.warn(`[Unblock] Attempt failed with model ${modelName} on attempt ${i + 1}: ${err?.message || err}`);
            if (modelName === modelCandidates[modelCandidates.length - 1] && i === attempts - 1) {
              break;
            }
            const backoffTime = (i + 1) * 1500;
            await sleep(backoffTime);
          }
        }
        if (resultData) {
          break;
        }
      }

      if (!resultData) {
        throw lastError || new Error("All model fallback attempts failed for roadblock unblocking.");
      }

      return res.json(resultData);

    } catch (error: any) {
      console.error("API Error in /api/unblock:", error);
      return res.status(500).json({
        error: error?.message || "An unexpected error occurred while generating the intervention."
      });
    }
  });

  // API Route for plan-specific tactical chatbot adviser
  app.post("/api/plan-advisor", async (req, res) => {
    try {
      const { planTitle, urgencyScore, executionPlan, completedSteps, messages } = req.body;

      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: "Missing or invalid field: messages." });
      }

      // Check if API key is present
      if (!process.env.GEMINI_API_KEY) {
        return res.status(400).json({
          error: "GEMINI_API_KEY is not configured in the Secrets panel. Please configure it to use the AI chat."
        });
      }

      const client = getGeminiClient();

      const contextPrompt = `
        You are "The Ultimate Last-Minute Solution" tactical assistant. Your job is to give quick, incredibly supportive, specific peer-to-peer tactical advice.
        You are looking at the user's active deadline-rescue plan:
        - Plan Title: "${planTitle || 'Untitled Rescue Plan'}"
        - Urgency Threat Level: ${urgencyScore || 'Unknown'}/10
        - Plan Steps: ${JSON.stringify(executionPlan || [])}
        - Completed Step Numbers: ${JSON.stringify(completedSteps || [])}

        TONE:
        - Motivating, hyper-practical, and supportive.
        - Direct and peer-like. No fluff or corporate talk.
        - Keep responses concise (under 2-3 short paragraphs or clean bullet points) so they fit nicely in a mini-chat widget.

        CHAT HISTORY & NEW QUERY:
        ${messages.map(m => `${m.role.toUpperCase()}: ${m.content}`).join("\n")}

        Respond in clean JSON format matching the schema below.
      `;

      const modelCandidates = ["gemini-2.5-flash", "gemini-1.5-flash"];
      let lastError: any = null;
      let advisorData: any = null;

      const schemaConfig = {
        type: Type.OBJECT,
        properties: {
          response: {
            type: Type.STRING,
            description: "Direct tactical help, specific micro-tips, or answers to the user's question, using Markdown. Keep it brief."
          }
        },
        required: ["response"]
      };

      const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

      for (const modelName of modelCandidates) {
        let attempts = 2;
        for (let i = 0; i < attempts; i++) {
          try {
            console.log(`[Advisor] Attempting generation with model: ${modelName} (Attempt ${i + 1}/${attempts})`);
            const response = await client.models.generateContent({
              model: modelName,
              contents: contextPrompt,
              config: {
                responseMimeType: "application/json",
                responseSchema: schemaConfig
              }
            });

            const responseText = response.text;
            if (responseText) {
              advisorData = JSON.parse(responseText);
              break;
            }
          } catch (err: any) {
            lastError = err;
            console.warn(`[Advisor] Attempt failed with model ${modelName} on attempt ${i + 1}: ${err?.message || err}`);
            if (modelName === modelCandidates[modelCandidates.length - 1] && i === attempts - 1) {
              break;
            }
            const backoffTime = (i + 1) * 1500;
            await sleep(backoffTime);
          }
        }
        if (advisorData) {
          break;
        }
      }

      if (!advisorData) {
        throw lastError || new Error("All model fallback attempts failed for plan adviser.");
      }

      return res.json(advisorData);

    } catch (error: any) {
      console.error("API Error in /api/plan-advisor:", error);
      return res.status(500).json({
        error: error?.message || "An unexpected error occurred in the plan advisor chat."
      });
    }
  });

  // API Route for sending actual OTP to registered email
  app.post("/api/send-otp", async (req, res) => {
    try {
      const { email, otp } = req.body;

      if (!email || !otp) {
        return res.status(400).json({ error: "Missing email or OTP code." });
      }

      const smtpHost = process.env.SMTP_HOST || "smtp.gmail.com";
      const smtpPort = parseInt(process.env.SMTP_PORT || "587");
      const smtpUser = process.env.SMTP_USER;
      const smtpPass = process.env.SMTP_PASS;
      const smtpFrom = process.env.SMTP_FROM || `"Focus Cockpit Security" <noreply@focus-cockpit.io>`;

      if (!smtpUser || !smtpPass) {
        return res.status(400).json({
          error: "SMTP credentials are not configured. To send a real email, please add SMTP_USER and SMTP_PASS environment variables in the Secrets panel in AI Studio."
        });
      }

      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      const mailOptions = {
        from: smtpFrom,
        to: email,
        subject: "🔒 Focus Cockpit - Your Temporary Password Reset OTP Code",
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff; color: #1e293b;">
            <div style="text-align: center; margin-bottom: 24px;">
              <span style="font-size: 32px;">⏰</span>
              <h2 style="margin: 12px 0 4px 0; font-size: 20px; font-weight: 800; color: #0f172a; tracking: -0.025em;">Focus Cockpit</h2>
              <p style="margin: 0; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: #ef4444;">Emergency Security Access</p>
            </div>
            
            <p style="font-size: 14px; line-height: 1.5; color: #475569;">We received a request to configure a new secret password for your cockpit pilot account under <strong>${email}</strong>.</p>
            
            <div style="background-color: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 12px; padding: 20px; text-align: center; margin: 24px 0;">
              <p style="margin: 0 0 8px 0; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #64748b;">Your 6-Digit One-Time Password (OTP)</p>
              <div style="font-family: 'SF Mono', SFMono-Regular, Consolas, 'Liberation Mono', Menlo, Courier, monospace; font-size: 32px; font-weight: 800; letter-spacing: 0.25em; color: #d97706; margin-bottom: 4px;">${otp}</div>
              <p style="margin: 0; font-size: 11px; color: #94a3b8;">This security code is active for 15 minutes. Never share this code.</p>
            </div>
            
            <p style="font-size: 12px; line-height: 1.5; color: #64748b;">If you did not make this request, you can safely ignore this email. Your cockpit access is secure.</p>
            
            <hr style="border: 0; border-top: 1px solid #f1f5f9; margin: 24px 0;" />
            
            <div style="text-align: center; font-size: 10px; color: #94a3b8; font-family: monospace;">
              Focus Cockpit Core v1.2 Elite &bull; Dedicated Ultimate Last-Minute Solution
            </div>
          </div>
        `
      };

      await transporter.sendMail(mailOptions);
      return res.json({ success: true, message: `OTP email successfully sent to ${email}` });

    } catch (error: any) {
      console.error("SMTP error sending email:", error);
      return res.status(500).json({
        error: error?.message || "An unexpected error occurred while dispatching the SMTP mail."
      });
    }
  });

  // Setup Vite Dev Server / Static Files middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
