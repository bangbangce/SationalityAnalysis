
import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult, RequirementStatus } from "./types";

// 使用环境变量中的 API_KEY 初始化
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const ANALYSIS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    overallScore: { type: Type.NUMBER, description: "总分 (0-100)" },
    status: { type: Type.STRING, description: "必须是 'APPROVED' (通过) 或 'REJECTED' (打回)" },
    summary: { type: Type.STRING, description: "分析报告的高层级总结" },
    completeness: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: "固定为 '完整性'" },
        score: { type: Type.NUMBER },
        feedback: { type: Type.STRING, description: "关于文档是否包含所有必要元素的反馈" },
        status: { type: Type.STRING, description: "'Pass', 'Fail' 或 'Warning'" }
      },
      required: ["title", "score", "feedback", "status"]
    },
    logic: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: "固定为 '逻辑一致性'" },
        score: { type: Type.NUMBER },
        feedback: { type: Type.STRING, description: "关于需求之间是否存在矛盾的反馈" },
        status: { type: Type.STRING, description: "'Pass', 'Fail' 或 'Warning'" }
      },
      required: ["title", "score", "feedback", "status"]
    },
    feasibility: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: "固定为 '可行性'" },
        score: { type: Type.NUMBER },
        feedback: { type: Type.STRING, description: "关于技术实现和时间成本的反馈" },
        status: { type: Type.STRING, description: "'Pass', 'Fail' 或 'Warning'" }
      },
      required: ["title", "score", "feedback", "status"]
    },
    clarity: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: "固定为 '清晰度'" },
        score: { type: Type.NUMBER },
        feedback: { type: Type.STRING, description: "关于语言表达是否准确、无歧义的反馈" },
        status: { type: Type.STRING, description: "'Pass', 'Fail' 或 'Warning'" }
      },
      required: ["title", "score", "feedback", "status"]
    },
    recommendations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "具体的改进建议列表"
    }
  },
  required: ["overallScore", "status", "summary", "completeness", "logic", "feasibility", "clarity", "recommendations"]
};

export const analyzeRequirement = async (content: string, description?: string): Promise<AnalysisResult> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: `请对以下项目需求文档及提供的补充说明进行深度合理性分析。
    
    【核心需求文档】：
    ${content}
    
    【项目补充说明】：
    ${description || '无'}
    
    分析准则：
    1. 只有当总分（overallScore）达到 80 分及以上，且没有关键部分被标记为 'Fail' 时，状态才应为 'APPROVED'。
    2. 请务必结合补充说明中的背景、目标或约束条件来评估需求的可行性和逻辑。`,
    config: {
      systemInstruction: "你是一位资深产品分析师和质量保证专家，在软件开发生命周期（SDLC）方面拥有深厚造诣。你的目标是严格验证需求，以防止下游项目失败。请务必使用中文进行回复。",
      responseMimeType: "application/json",
      responseSchema: ANALYSIS_SCHEMA
    },
  });

  const resultText = response.text || "{}";
  const result = JSON.parse(resultText.trim());
  return result;
};
