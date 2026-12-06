import type { Request,Response} from "express";
import { aiRes, generateRallyInsights, analyzeRallyConversation } from "../services/ai.service.js";
import { resolvePendingTaskAction } from "../services/ai.tools.service.js";
import {
  appendAIConversation,
  getAIConversation,
  type AIConversationEntry,
} from "../services/ai.conversation.service.js";

export const chatWithAi = async(req: Request, res: Response) => {
    try {
        const {prompt, rallyId} = req.body;
        const userId = res.locals.userId;

        if(!prompt || typeof prompt !== "string" || !prompt.trim()){
            return res.status(400).json({
                status: "error",
                message: "Prompt is required",
            });
        }

        if (!rallyId || typeof rallyId !== "string") {
            return res.status(400).json({
                status: "error",
                message: "Rally ID is required",
            });
        }

        const response = await aiRes(prompt, rallyId,userId);
        const messages: AIConversationEntry[] = [{ role: "user", content: prompt.trim() }];
        if (typeof response.text === "string" && response.text.trim()) {
            messages.push({ role: "assistant", content: response.text.trim() });
        }
        for (const result of response.executionResults) {
            const pendingAction = result.pendingAction;
            if (pendingAction?.payload?.title) {
                messages.push({
                    role: "assistant",
                    content: `Suggested task: ${pendingAction.payload.title}`,
                });
            }
        }
        await appendAIConversation(rallyId, userId, messages);

        return res.status(200).json({
            status: "success",
            data: {
                response,
            },
        });
    } catch (err) {
        console.error("AI controller Error: ", err);

        return res.status(500).json({
            status: "error",
            message: "Failed to generate AI response",
        });
    }
}

export const resolveAIAction = async (
  req: Request,
  res: Response
) => {
  try {
    const rallyId = req.params.rallyId;
    const actionId = req.params.actionId;
    const { decision } = req.body;
    const userId = res.locals.userId;

    if (
  typeof rallyId !== "string" ||
  typeof actionId !== "string"
) {
  return res.status(400).json({
    status: "error",
    message: "Invalid Rally ID or Action ID",
  });
}

    // Validate decision
    if (!["CONFIRM", "REJECT"].includes(decision)) {
      return res.status(400).json({
        status: "error",
        message: "Decision must be CONFIRM or REJECT",
      });
    }

    const result = await resolvePendingTaskAction(
      actionId,
      rallyId,
      userId,
      decision
    );
    const resolutionMessage =
      result && typeof result === "object" && "message" in result &&
      typeof result.message === "string"
        ? result.message
        : `Task suggestion ${decision.toLowerCase()}ed.`;
    await appendAIConversation(rallyId, userId, [
      {
        role: "user",
        content: decision === "CONFIRM"
          ? "Confirm the suggested task"
          : "Reject the suggested task",
      },
      { role: "assistant", content: resolutionMessage },
    ]);

    return res.status(200).json({
      status: "success",
      data: result,
    });

  } catch (error) {
    console.error("AI Action Error:", error);

    const message =
      error instanceof Error ? error.message : "Something went wrong";

    const statusCode =
      message === "Pending action not found" ? 404 :
      message === "Unsupported action type" ? 400 :
      500;

    return res.status(statusCode).json({
      status: "error",
      message,
    });
  }
};

export const getRallyInsights = async(req: Request, res: Response) => {
  try {
    const{rallyId} = req.params;
    const userId = res.locals.userId;

    if(!rallyId || typeof rallyId !== "string"){
      return res.status(400).json({
        status: "error",
        message: "Rally ID is required",
      });
    }

    const result = await generateRallyInsights(
      rallyId, userId
    );
    const insights = result && typeof result === "object" && "insights" in result &&
      typeof result.insights === "string" ? result.insights : "No Rally insights were returned.";
    await appendAIConversation(rallyId, userId, [
      { role: "user", content: "Show me Rally insights" },
      { role: "assistant", content: insights },
    ]);

    return res.status(200).json({
      status: "success",
      data: result,
    });

  } catch (err) {
    console.error("Rally Insights Error:", err);

    return res.status(500).json({
      status: "error",
      message:
        err instanceof Error
          ? err.message
          : "Failed to generate Rally insights",
    });
  }
}

export const analyzeConversation = async(req: Request, res: Response) => {
  try {
    const {rallyId} = req.params;
    const userId = res.locals.userId;
    const {question} = req.body;

    if(!rallyId || typeof rallyId !== "string"){
      return res.status(400).json({
        status: "error",
        message: "Rally ID is required",
      });
    }

    if (
  question !== undefined &&
  (typeof question !== "string" ||
    !question.trim() ||
    question.length > 1000)
) {
  return res.status(400).json({
    status: "error",
    message: "Question must be between 1 and 1000 characters",
  });
}

    const result = await analyzeRallyConversation(rallyId, userId, question);
    const analysis = result && typeof result === "object" && "analysis" in result &&
      typeof result.analysis === "string" ? result.analysis : "No conversation analysis was returned.";
    await appendAIConversation(rallyId, userId, [
      {
        role: "user",
        content: question?.trim() || "Analyze the Rally conversation",
      },
      { role: "assistant", content: analysis },
    ]);

    return res.status(200).json({
      status: "success",
      data: result
    });
  } catch (err) {
    console.error("Conversation Analysis Error: ", err);

    return res.status(500).json({
      status: "error",
      message: err instanceof Error ? err.message : "Failed to analyze conversation",
    });
  }
}

export const getAIConversationHistory = async (req: Request, res: Response) => {
  const { rallyId } = req.params;
  const userId = res.locals.userId;

  if (!rallyId || typeof rallyId !== "string") {
    return res.status(400).json({
      status: "error",
      message: "Rally ID is required",
    });
  }

  try {
    const messages = await getAIConversation(rallyId, userId);
    return res.status(200).json({
      status: "success",
      data: { messages },
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Rally not found or access denied") {
      return res.status(404).json({
        status: "error",
        message: "Rally not found",
      });
    }

    console.error("AI conversation history error:", error);
    return res.status(500).json({
      status: "error",
      message: "Failed to fetch AI conversation history",
    });
  }
};