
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
                        할 일: ${task.trim()}

                        JSON 객체 하나만 반환해줘. 마크다운 코드 블록은 쓰지 마.
                        estimatedTime은 분 단위의 양의 정수 하나로 작성해줘.
                        reason은 짧은 한국어 문장으로 작성해줘.
                        예시: {"estimatedTime":18,"reason":"10페이지를 읽는 시간을 반영했습니다."}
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

let result;

try {
  result = JSON.parse(estimate);
} catch {
  return res.status(502).json({
    error: "Gemini 응답을 읽을 수 없습니다."
  });
}

const { estimatedTime, reason } = result ?? {};

if (
  !Number.isInteger(estimatedTime) ||
  estimatedTime < 1 ||
  typeof reason !== "string" ||
  !reason.trim()
) {
  return res.status(502).json({
    error: "Gemini가 예상 시간이나 이유를 올바르게 반환하지 않았습니다."
  });
}

return res.status(200).json({
  estimatedTime,
  reason: reason.trim()
});
  } catch (error) {
    return res.status(500).json({
      error: "서버 오류가 발생했습니다."
    });
  }
}
