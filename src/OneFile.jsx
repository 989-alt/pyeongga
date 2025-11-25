import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Settings, Copy, RefreshCw, ChevronDown, ChevronUp, FileText, Check, AlertCircle, Key, ExternalLink } from 'lucide-react';

const OneFile = () => {
  // --- State Management ---
  const [inputs, setInputs] = useState([
    { id: 1, text: '', results: null }
  ]);
  const [config, setConfig] = useState({
    veryGood: 1, // 매우 잘함
    good: 1,     // 잘함
    average: 1,  // 보통
    needsImprovement: 1 // 노력요함
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  
  // API Key State
  const [apiKey, setApiKey] = useState('');
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);

  // --- Effects ---
  useEffect(() => {
    // Load API Key from local storage on mount
    const savedKey = localStorage.getItem('gemini_api_key');
    if (savedKey) {
      setApiKey(savedKey);
    } else {
      setShowApiKeyInput(true); // Show input if no key found
    }
  }, []);

  // --- Configuration Helpers ---
  const handleConfigChange = (key, value) => {
    let newValue = parseInt(value, 10);
    if (isNaN(newValue)) newValue = 0;
    
    // Clamp value between 0 and 40
    newValue = Math.max(0, Math.min(newValue, 40));
    
    setConfig(prev => ({ ...prev, [key]: newValue }));
  };

  const saveApiKey = (key) => {
    setApiKey(key);
    localStorage.setItem('gemini_api_key', key);
  };

  // --- Input Management ---
  const addInput = () => {
    const newId = inputs.length > 0 ? Math.max(...inputs.map(i => i.id)) + 1 : 1;
    setInputs([...inputs, { id: newId, text: '', results: null }]);
  };

  const removeInput = (id) => {
    if (inputs.length === 1) {
      setInputs([{ id: 1, text: '', results: null }]);
      return;
    }
    setInputs(inputs.filter(input => input.id !== id));
  };

  const updateInputText = (id, text) => {
    setInputs(inputs.map(input => input.id === id ? { ...input, text } : input));
  };

  const toggleAccordion = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  // --- API Interaction (Gemini) ---
  const generateComments = async () => {
    // Validation
    if (!apiKey.trim()) {
      setError("API 키가 필요합니다. 상단 열쇠 아이콘을 눌러 키를 입력해주세요.");
      setShowApiKeyInput(true);
      window.scrollTo(0, 0);
      return;
    }

    const filledInputs = inputs.filter(i => i.text.trim() !== '');
    if (filledInputs.length === 0) {
      setError("최소 하나의 성취 수준을 입력해주세요.");
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      // Construct the prompt
      const promptData = filledInputs.map(input => ({
        id: input.id,
        standard: input.text
      }));

      const systemPrompt = `
        당신은 학교생활기록부 기재를 돕는 교육 평가 전문가입니다.
        사용자가 입력한 '성취 기준(Achievement Standard)'의 내용을 바탕으로 수준별 평가 문구(평어)를 작성해야 합니다.

        [매우 중요한 작성 규칙]
        1. **맥락 엄수 (Relevance)**: 생성되는 모든 문장은 반드시 입력된 '성취 기준'의 내용과 맥락을 유지해야 합니다. 입력된 내용에 없는 새로운 활동이나 전혀 다른 주제를 창작하지 마세요. 입력된 문장의 단어, 표현, 어순을 다양하게 바꾸되 본래의 의미는 지키세요.
        2. **수준별 필수 생성**: 요청받은 개수(count)가 1 이상인 경우, **모든 수준(매우 잘함, 잘함, 보통, 노력요함)**에 대해 문장을 빠짐없이 생성해야 합니다.
           - **매우 잘함**: 성취 기준을 탁월하게 달성하고 주도적인 태도를 보임. (~함. ~임.)
           - **잘함**: 성취 기준을 우수하게 달성하고 이해도가 높음. (~함. ~임.)
           - **보통**: 성취 기준을 대체로 이해하고 수행함. (~함. ~임.)
           - **노력요함**: 성취 기준 달성에 부분적인 어려움이 있어 격려나 도움이 필요함. (~함. ~임.)
        3. **문체**: 반드시 '~함.', '~임.', '~음.' 등의 명사형 종결 어미로 끝나는 간결한 문장이어야 합니다.
        4. **다양성**: 같은 수준 내에서도 문장 구조나 어휘를 조금씩 다르게 하여 서로 다른 문장을 만드세요.
        5. **출력 형식**: 오직 JSON 형식으로만 응답하세요.
      `;

      const userQuery = JSON.stringify({
        requests: promptData,
        config: {
          veryGood_count: config.veryGood,
          good_count: config.good,
          average_count: config.average,
          needsImprovement_count: config.needsImprovement
        }
      });

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: userQuery }] }],
            systemInstruction: { parts: [{ text: systemPrompt }] },
            generationConfig: {
              responseMimeType: "application/json",
              responseSchema: {
                type: "OBJECT",
                properties: {
                  results: {
                    type: "ARRAY",
                    items: {
                      type: "OBJECT",
                      properties: {
                        id: { type: "INTEGER" },
                        veryGood: { type: "ARRAY", items: { type: "STRING" } },
                        good: { type: "ARRAY", items: { type: "STRING" } },
                        average: { type: "ARRAY", items: { type: "STRING" } },
                        needsImprovement: { type: "ARRAY", items: { type: "STRING" } }
                      }
                    }
                  }
                }
              }
            }
          }),
        }
      );

      if (!response.ok) {
        if (response.status === 400 || response.status === 403) {
           throw new Error("API 키가 올바르지 않거나 만료되었습니다. 키를 확인해주세요.");
        }
        throw new Error(`API 오류: ${response.status}`);
      }

      const data = await response.json();
      const generatedContent = JSON.parse(data.candidates[0].content.parts[0].text);
      
      // Merge results back into inputs
      const newInputs = inputs.map(input => {
        const result = generatedContent.results.find(r => r.id === input.id);
        if (result) {
          return {
            ...input,
            results: {
              veryGood: result.veryGood || [],
              good: result.good || [],
              average: result.average || [],
              needsImprovement: result.needsImprovement || []
            }
          };
        }
        return input;
      });

      setInputs(newInputs);
      // Auto expand the first result if valid
      if(newInputs.length > 0) setExpandedId(newInputs[0].id);

    } catch (err) {
      console.error(err);
      setError(err.message || "평어 생성 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.");
    } finally {
      setIsGenerating(false);
    }
  };

  // --- Clipboard Helper ---
  const copyToClipboard = (text, id) => {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy'); // Legacy fallback
    document.body.removeChild(textArea);
    
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // --- Render Components ---
  const LevelCounter = ({ label, valueKey, colorClass }) => (
    <div className="flex flex-col items-center bg-white p-3 rounded-lg shadow-sm border border-slate-200">
      <span className={`text-sm font-bold mb-2 ${colorClass}`}>{label}</span>
      <div className="flex items-center justify-center w-full">
        <input 
          type="number"
          min="0"
          max="40"
          value={config[valueKey]}
          onChange={(e) => handleConfigChange(valueKey, e.target.value)}
          className="w-20 p-2 text-center text-lg font-semibold border border-slate-200 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
        />
      </div>
      <span className="text-xs text-slate-400 mt-2">개 생성 (최대 40)</span>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800 pb-20">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="bg-indigo-600 text-white p-2 rounded-lg">
                <FileText size={24} />
              </div>
              <h1 className="text-xl font-bold text-slate-800">평어 생성기</h1>
            </div>
            
            {/* API Key Toggle Button */}
            <button 
              onClick={() => setShowApiKeyInput(!showApiKeyInput)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors ${
                apiKey ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' : 'bg-red-50 text-red-600 border border-red-200 animate-pulse'
              }`}
            >
              <Key size={16} />
              {apiKey ? 'API 키 설정됨' : 'API 키 입력 필요'}
            </button>
          </div>

          {/* API Key Input Section (Collapsible) */}
          {showApiKeyInput && (
            <div className="mt-4 p-4 bg-slate-50 rounded-xl border border-indigo-100 animate-in fade-in slide-in-from-top-2">
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Google Gemini API 키 입력
              </label>
              <div className="flex gap-2">
                <input
                  type="password"
                  placeholder="AI Studio에서 발급받은 API 키를 입력하세요"
                  className="flex-grow p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-slate-800"
                  value={apiKey}
                  onChange={(e) => saveApiKey(e.target.value)}
                />
                <a 
                  href="https://aistudio.google.com/app/apikey" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 px-4 py-2 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition-colors text-sm font-medium whitespace-nowrap"
                >
                  키 발급받기 <ExternalLink size={14} />
                </a>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                * 입력한 키는 서버로 전송되지 않고 브라우저에만 저장됩니다. (안심하고 사용하세요!)
              </p>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-8">
        
        {/* Configuration Section */}
        <section className="bg-indigo-50 rounded-xl p-6 border border-indigo-100">
          <div className="flex items-center gap-2 mb-4">
            <Settings size={20} className="text-indigo-600" />
            <h2 className="text-lg font-bold text-indigo-900">생성 설정</h2>
            <p className="text-sm text-indigo-700 ml-2">각 수준별로 생성할 문장의 개수를 입력하세요. (최대 40개)</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <LevelCounter label="매우 잘함" valueKey="veryGood" colorClass="text-blue-600" />
            <LevelCounter label="잘함" valueKey="good" colorClass="text-green-600" />
            <LevelCounter label="보통" valueKey="average" colorClass="text-yellow-600" />
            <LevelCounter label="노력 요함" valueKey="needsImprovement" colorClass="text-orange-600" />
          </div>
        </section>

        {/* Input Section */}
        <section className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold text-slate-800">성취 기준 입력</h2>
            <button 
              onClick={addInput}
              className="flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700 bg-indigo-50 px-3 py-2 rounded-lg transition-colors"
            >
              <Plus size={16} />
              성취 기준 추가
            </button>
          </div>

          <div className="space-y-4">
            {inputs.map((input, index) => (
              <div key={input.id} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-4 flex gap-4 items-start">
                  <div className="bg-slate-100 text-slate-500 w-8 h-8 rounded-full flex items-center justify-center font-bold flex-shrink-0">
                    {index + 1}
                  </div>
                  <div className="flex-grow">
                    <textarea
                      placeholder="예) 자신이 꿈꾸는 바람직한 삶을 구체적으로 떠올리고 자신의 구상에 적합한 방법으로 적절하게 표현한다."
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all resize-none h-24 text-slate-700"
                      value={input.text}
                      onChange={(e) => updateInputText(input.id, e.target.value)}
                    />
                  </div>
                  <button 
                    onClick={() => removeInput(input.id)}
                    className="text-slate-400 hover:text-red-500 p-2 hover:bg-red-50 rounded-lg transition-colors"
                    title="삭제"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>

                {/* Results Display within Accordion */}
                {input.results && (
                  <div className="border-t border-slate-100">
                    <button 
                      onClick={() => toggleAccordion(input.id)}
                      className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100 transition-colors"
                    >
                      <span className="font-semibold text-indigo-700">
                        ✨ 생성된 평어 보기
                      </span>
                      {expandedId === input.id ? <ChevronUp size={20} className="text-slate-500"/> : <ChevronDown size={20} className="text-slate-500"/>}
                    </button>
                    
                    {expandedId === input.id && (
                      <div className="p-6 space-y-6 bg-white animate-in fade-in slide-in-from-top-2 duration-200">
                        {/* Level Groups */}
                        {[
                          { key: 'veryGood', title: '매우 잘함', color: 'bg-blue-50 text-blue-800 border-blue-200' },
                          { key: 'good', title: '잘함', color: 'bg-green-50 text-green-800 border-green-200' },
                          { key: 'average', title: '보통', color: 'bg-yellow-50 text-yellow-800 border-yellow-200' },
                          { key: 'needsImprovement', title: '노력 요함', color: 'bg-orange-50 text-orange-800 border-orange-200' }
                        ].map((level) => (
                           input.results[level.key].length > 0 && (
                            <div key={level.key} className="space-y-3">
                              <h4 className={`inline-block px-3 py-1 rounded-full text-sm font-bold border ${level.color}`}>
                                {level.title}
                              </h4>
                              <div className="grid gap-3">
                                {input.results[level.key].map((sentence, idx) => {
                                  const uniqueKey = `${input.id}-${level.key}-${idx}`;
                                  return (
                                    <div key={uniqueKey} className="group relative bg-white border border-slate-200 rounded-lg p-4 hover:shadow-md hover:border-indigo-200 transition-all">
                                      <p className="text-slate-700 leading-relaxed pr-8">{sentence}</p>
                                      <button
                                        onClick={() => copyToClipboard(sentence, uniqueKey)}
                                        className="absolute top-3 right-3 p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors opacity-0 group-hover:opacity-100"
                                        title="복사하기"
                                      >
                                        {copiedId === uniqueKey ? <Check size={18} className="text-green-600" /> : <Copy size={18} />}
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                           )
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2 animate-pulse">
            <AlertCircle size={20} />
            {error}
          </div>
        )}

        {/* Action Button */}
        <div className="flex justify-center pt-4">
          <button
            onClick={generateComments}
            disabled={isGenerating}
            className={`
              flex items-center gap-3 px-8 py-4 rounded-xl text-lg font-bold text-white shadow-lg shadow-indigo-200 transform transition-all
              ${isGenerating 
                ? 'bg-indigo-400 cursor-not-allowed' 
                : 'bg-indigo-600 hover:bg-indigo-700 hover:scale-105 active:scale-95'
              }
            `}
          >
            {isGenerating ? (
              <>
                <RefreshCw size={24} className="animate-spin" />
                평어 생성 중...
              </>
            ) : (
              <>
                <FileText size={24} />
                평어 생성하기
              </>
            )}
          </button>
        </div>

      </main>

      {/* Footer */}
      <footer className="text-center text-slate-400 text-sm py-8">
        <p>© 2024 평어 생성기 | Teachers' Assistant AI</p>
      </footer>
    </div>
  );
};

export default OneFile;