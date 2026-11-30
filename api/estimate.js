
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  const { task } = req.body || {};

  if (typeof task !== "string" || !task.trim() || task.length > 500) {
    return res.status(400).json({
      error: "할 일을 1~500자로 입력해주세요."
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: "API Key가 설정되지 않았습니다."
    });
  }

  try {
    const model = process.env.GEMINI_MODEL || "gemini-3.1-flash-lite";
    //console.log("Using Gemini Model:", model);

    console.log("Using Gemini Model:", model);
    console.log("API Key exists:", !!apiKey);
    console.log("API Key length:", apiKey.length);
    console.log("Gemini request started");
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `
                    다음 할 일의 예상 소요 시간을 알려줘.
                    할 일: ${task}

                    예상 시간과 간단한 이유를
                    한국어로 답변해줘.
                  `
                }
              ]
            }
          ]
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {


  return res.status(502).json({
    error: "Gemini API 요청에 실패했습니다.",
    status: response.status
  });
}

    const estimate = data.candidates?.[0]?.content?.parts
      ?.filter(part => !part.thought)
      .map(part => part.text || "")
      .join("")
      .trim();

    if (!estimate) {
      return res.status(502).json({
        error: "Gemini 응답이 없습니다."
      });
    }

    return res.status(200).json({ estimate });

  } catch (error) {
    return res.status(500).json({
      error: "서버 오류가 발생했습니다."
    });
  }
}
