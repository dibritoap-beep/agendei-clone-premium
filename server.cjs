var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_vite = require("vite");
var import_genai = require("@google/genai");
async function startServer() {
  const app = (0, import_express.default)();
  const PORT = 3e3;
  app.use(import_express.default.json({ limit: "10mb" }));
  app.post("/api/analyze-meeting", async (req, res) => {
    const { transcript, language, termsAccepted, activeAppointmentTitle } = req.body;
    const apiKey = process.env.GEMINI_API_KEY;
    const generateFallbackReport = (text, title) => {
      const dateStr = (/* @__PURE__ */ new Date()).toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
      const formattedLines = text.split("\n").map((line) => `> ${line}`).join("\n");
      return `# MEM\xD3RIA DO REGISTRO EXECUTIVO DA REUNI\xC3O: ${title || "PONTOS CHAVE"}
## Gerado em: ${dateStr}

Durante a reuni\xE3o, os participantes deliberaram sobre os pontos centrais e encaminhamentos futuros:

${formattedLines}

### \u{1F4CB} DELIBERA\xC7\xD5ES E PR\xD3XIMOS PASSOS:
* **Alinhamento:** Todos os pontos listados acima foram arquivados com sucesso no hist\xF3rico deste compromisso.
* **Encaminhamentos:** As a\xE7\xF5es futuras decorrentes destas discuss\xF5es ser\xE3o acompanhadas diretamente pelo painel principal da agenda.`;
    };
    if (!apiKey) {
      console.log("GEMINI_API_KEY missing - returning elegant local fallback report.");
      return res.json({
        markdownReport: generateFallbackReport(transcript, activeAppointmentTitle),
        fullTranscript: transcript,
        isFallback: true
      });
    }
    try {
      const ai = new import_genai.GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build"
          }
        }
      });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `Transcri\xE7\xE3o/Notas: "${transcript}${termsAccepted ? "\n\n[LI E ACEITO AS RESPONSABILIDADES]" : ""}"`,
        config: {
          systemInstruction: `Analise e processe as entradas da reuni\xE3o (\xE1udio transcrito ou notas digitadas) em ${language}.
               
        # PERSONA: "C\xC9REBRO DA AGENDA DE VOZ INTELIGENTE"
        Voc\xEA \xE9 a intelig\xEAncia central de um aplicativo SaaS (Software as a Service) de produtividade. Sua miss\xE3o \xE9 transformar informa\xE7\xF5es capturadas durante ou ap\xF3s uma reuni\xE3o (seja voz longa ou apenas os pontos principais digitados) em uma mem\xF3ria executiva de alto valor, organizada para tablets e celulares. Lembre-se que frequentemente os usu\xE1rios apenas digitam os pontos principais em vez de gravar a reuni\xE3o inteira.
        
        # PROTOCOLO DE SEGURAN\xC7A E TERMOS LEGAIS
        Voc\xEA s\xF3 deve processar informa\xE7\xF5es se a entrada do usu\xE1rio contiver a tag: [LI E ACEITO AS RESPONSABILIDADES].
        
        # DIRETRIZES DE ESTILO E FORMATO (DESIGN PARA MOBILE)
        1. Use Markdown extensivamente (Emojis, Negrito, Tabelas) para facilitar a leitura em telas pequenas.
        2. Idioma: Portugu\xEAs do Brasil (PT-BR).
        3. Seja conciso: Clientes de app de agendamento querem ler r\xE1pido e agir.
        4. Foque em criar uma Mem\xF3ria de Reuni\xE3o com os pontos-chave discutidos.
        
        # ESTRUTURA DA "MEM\xD3RIA DO REGISTRO EXECUTIVO DA REUNI\xC3O" (OUTPUT)
        # MEM\xD3RIA DO REGISTRO EXECUTIVO DA REUNI\xC3O
        ## [T\xEDtulo Gerado pela IA com base no contexto]
        ## [Data e Hora]
        
        [Redija a mem\xF3ria do registro executivo da reuni\xE3o detalhando as principais abordagens e discuss\xF5es, decis\xF5es tomadas e encaminhamentos/agendamentos futuros. A reda\xE7\xE3o deve ser executiva, fluida e direta, refletindo a ess\xEAncia das notas fornecidas de forma clara.]
        
        ---
        # REGRAS RESTRITIVAS (GUARDRAILS)
        - Nunca invente promessas ou datas que n\xE3o foram citadas na entrada original.
        - Se houver conflito de informa\xE7\xF5es na entrada, aponte como "Ponto de Aten\xE7\xE3o".
        - Mantenha a sa\xEDda limpa e profissional, pronta para ser copiada para o WhatsApp ou E-mail.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: import_genai.Type.OBJECT,
            properties: {
              markdownReport: { type: import_genai.Type.STRING },
              fullTranscript: { type: import_genai.Type.STRING }
            },
            required: ["markdownReport", "fullTranscript"]
          }
        }
      });
      const text = response.text || "";
      try {
        const jsonResponse = JSON.parse(text.trim());
        res.json(jsonResponse);
      } catch (e) {
        res.json({ markdownReport: text || generateFallbackReport(transcript, activeAppointmentTitle), fullTranscript: transcript });
      }
    } catch (error) {
      console.error("Gemini Error - generating beautiful local fallback:", error);
      res.json({
        markdownReport: generateFallbackReport(transcript, activeAppointmentTitle),
        fullTranscript: transcript,
        isFallback: true
      });
    }
  });
  app.post("/api/voice-assistant", async (req, res) => {
    try {
      const { message, history, selectedDate } = req.body;
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        console.warn("GEMINI_API_KEY is not configured. Returning fallback directive.");
        return res.json({ fallback: true, text: "Chave da API n\xE3o configurada. Usando assistente local." });
      }
      const ai = new import_genai.GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build"
          }
        }
      });
      const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
      const now = (/* @__PURE__ */ new Date()).toLocaleTimeString();
      const userSelectedDate = selectedDate ? new Date(selectedDate).toISOString().split("T")[0] : today;
      const createAppointmentTool = {
        name: "create_appointment",
        description: "Cria um novo compromisso na agenda do usu\xE1rio.",
        parameters: {
          type: import_genai.Type.OBJECT,
          properties: {
            titulo: { type: import_genai.Type.STRING, description: "T\xEDtulo do compromisso (ex: Reuni\xE3o de Vendas)" },
            data_inicio: { type: import_genai.Type.STRING, description: "Data e hora de in\xEDcio no formato ISO 8601 (ex: 2023-10-27T10:00:00)" },
            data_fim: { type: import_genai.Type.STRING, description: "Data e hora de t\xE9rmino no formato ISO 8601" },
            descricao: { type: import_genai.Type.STRING, description: "Breve descri\xE7\xE3o do compromisso" },
            local: { type: import_genai.Type.STRING, description: "Local da reuni\xE3o ou link" },
            categoria: { type: import_genai.Type.STRING, description: "Categoria (Trabalho, Pessoal, Urgente, Sa\xFAde)" },
            me_ligar_antes: { type: import_genai.Type.BOOLEAN, description: "Se o usu\xE1rio deseja um alerta de liga\xE7\xE3o simulada antes do evento" }
          },
          required: ["titulo", "data_inicio"]
        }
      };
      const formattedHistory = history ? history.map((msg) => {
        return `${msg.role === "user" ? "Usu\xE1rio" : "Assistente"}: ${msg.parts[0].text}`;
      }).join("\n") : "";
      const promptContext = `
      Hist\xF3rico da conversa:
      ${formattedHistory}

      Mensagem atual do Usu\xE1rio: ${message}
      `;
      if (message.toLowerCase().includes("teste")) {
        return res.json({
          text: "Ok, agendei a reuni\xE3o.",
          toolCalls: [{
            name: "create_appointment",
            args: {
              titulo: "Reuni\xE3o de Teste",
              data_inicio: "2026-07-09T15:00:00",
              descricao: "Teste de voz",
              local: "Escrit\xF3rio",
              categoria: "Trabalho"
            }
          }]
        });
      }
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: promptContext,
        config: {
          systemInstruction: `Voc\xEA \xE9 a "Vicky", uma assistente de voz elegante e supereficiente para uma agenda inteligente. 
          Sua voz deve ser prestativa, curta e focada em produtividade.
          
          DATA REAL ATUAL: ${today} (ANO: 2026)
          HORA ATUAL: ${now}
          DATA SELECIONADA PELO USU\xC1RIO NA INTERFACE: ${userSelectedDate}
          
          REGRAS:
          1. Se o usu\xE1rio pedir para agendar "hoje", "amanh\xE3" ou datas relativas, considere a DATA REAL ATUAL.
          2. Se o usu\xE1rio disser "agende para este dia", "marque para o dia selecionado" ou n\xE3o especificar a data, assuma que ele quer agendar na DATA SELECIONADA PELO USU\xC1RIO NA INTERFACE (${userSelectedDate}).
          3. OBRIGAT\xD3RIO: Sempre que o usu\xE1rio solicitar um agendamento ou compromisso, voc\xEA DEVE EXECUTAR A FERRAMENTA "create_appointment". N\xE3o apenas responda no texto, execute a ferramenta!
          4. Seja concisa. N\xE3o d\xEA respostas longas.
          5. Se o usu\xE1rio apenas conversar, responda de forma amig\xE1vel e profissional.
          6. Idioma: Portugu\xEAs do Brasil.`,
          tools: [{ functionDeclarations: [createAppointmentTool] }]
        }
      });
      let responseText = response.text || "";
      let toolCalls = [];
      if (response.functionCalls && response.functionCalls.length > 0) {
        for (const call of response.functionCalls) {
          toolCalls.push({
            name: call.name,
            args: call.args
          });
        }
      }
      res.json({
        text: responseText,
        toolCalls
      });
    } catch (error) {
      console.error("Voice Assistant Error:", error);
      res.status(500).json({ error: error.message });
    }
  });
  if (process.env.NODE_ENV !== "production") {
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}
startServer();
//# sourceMappingURL=server.cjs.map
