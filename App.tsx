
import React, { useState } from 'react';
import { PodcastState, Language } from './types';
import { generatePodcastScript } from './services/geminiService';

const App: React.FC = () => {
  const [state, setState] = useState<PodcastState>({
    originalText: '',
    outputLanguage: Language.AUTO,
    roles: [
      { id: '1', name: 'Thanh Tâm', roleType: 'Host', voice: 'Kore', selected: true, gender: 'Nữ' },
      { id: '2', name: 'Lê Hải', roleType: 'Doctor', voice: 'Puck', selected: true, gender: 'Nam' },
      { id: '3', name: 'Phương Anh', roleType: 'Doctor', voice: 'Fenrir', selected: false, gender: 'Nữ' },
    ],
    generatedScript: [],
    isGenerating: false,
    isGeneratingAudio: false,
    audioUrl: null,
    selectedModel: 'gemini-flash-lite-latest',
  });

  const [progress, setProgress] = useState<{ current: number; total: number }>({ current: 0, total: 0 });
  const [copied, setCopied] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setState(prev => ({ ...prev, originalText: e.target.value }));
  };

  const handleRoleNameChange = (id: string, newName: string) => {
    setState(prev => ({
      ...prev,
      roles: prev.roles.map(r => r.id === id ? { ...r, name: newName } : r)
    }));
  };

  const handleGenderChange = (id: string, newGender: 'Nam' | 'Nữ') => {
    setState(prev => ({
      ...prev,
      roles: prev.roles.map(r => r.id === id ? { ...r, gender: newGender } : r)
    }));
  };

  const toggleRoleSelection = (id: string) => {
    setState(prev => {
      const activeRoles = prev.roles.filter(r => r.selected);
      const role = prev.roles.find(r => r.id === id);
      
      // Cho phép chọn ít nhất 1 nhân vật
      if (role?.selected && activeRoles.length <= 1) {
        alert("Cần chọn ít nhất 1 nhân vật để thực hiện kịch bản.");
        return prev;
      }

      return {
        ...prev,
        roles: prev.roles.map(r => r.id === id ? { ...r, selected: !r.selected } : r)
      };
    });
  };

  const handleLanguageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setState(prev => ({ ...prev, outputLanguage: e.target.value as Language }));
  };

  const handleModelChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setState(prev => ({ ...prev, selectedModel: e.target.value }));
  };

  const generateScript = async () => {
    if (!state.originalText.trim()) return;
    
    setState(prev => ({ ...prev, isGenerating: true, generatedScript: [] }));
    setProgress({ current: 0, total: 0 });
    setCopied(false);
    
    try {
      const script = await generatePodcastScript(
        state.originalText, 
        state.roles, 
        state.outputLanguage,
        state.selectedModel,
        (current, total) => setProgress({ current, total })
      );
      setState(prev => ({ ...prev, generatedScript: script, isGenerating: false }));
    } catch (error: any) {
      console.error(error);
      alert(error.message || "Lỗi khi tạo kịch bản. Thử lại hoặc chọn Flash Lite.");
      setState(prev => ({ ...prev, isGenerating: false }));
    }
  };

  const handleCopy = async () => {
    if (state.generatedScript.length === 0) return;
    const fullText = state.generatedScript
      .map(line => `${line.speaker} : ${line.text}`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy: ', err);
    }
  };

  const activeRolesCount = state.roles.filter(r => r.selected).length;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <header className="mb-12 text-center">
        <div className="inline-block px-4 py-1.5 rounded-full bg-indigo-900/30 border border-indigo-500/30 text-indigo-400 text-[10px] font-black uppercase tracking-widest mb-4">
          Professional Script Generator
        </div>
        <h1 className="text-6xl font-black bg-gradient-to-br from-indigo-400 via-purple-500 to-pink-500 bg-clip-text text-transparent mb-4 tracking-tight">
          Gemini Podcast Studio
        </h1>
        <p className="text-gray-400 text-lg font-light italic">
          {activeRolesCount === 1 ? 'Chế độ Độc thoại (Solo Podcast) đang kích hoạt' : 'Tự động chuyển thể nội dung • Xưng hô chuẩn mực.'}
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Side: Inputs */}
        <div className="lg:col-span-5 space-y-6 bg-gray-900/50 p-8 rounded-3xl border border-gray-800 shadow-2xl backdrop-blur-sm">
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-indigo-400 mb-2 uppercase tracking-[0.2em]">
                Mô hình AI
              </label>
              <select
                value={state.selectedModel}
                onChange={handleModelChange}
                className="w-full bg-gray-950 border border-gray-800 text-white rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 outline-none appearance-none cursor-pointer text-xs font-bold"
              >
                <option value="gemini-flash-lite-latest">Gemini Flash Lite (Ổn định nhất)</option>
                <option value="gemini-3-flash-preview">Gemini 3 Flash (Thông minh)</option>
                <option value="gemini-3-pro-preview">Gemini 3 Pro (Cao cấp)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-indigo-400 mb-2 uppercase tracking-[0.2em]">
                Ngôn Ngữ
              </label>
              <select
                value={state.outputLanguage}
                onChange={handleLanguageChange}
                className="w-full bg-gray-950 border border-gray-800 text-white rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 outline-none appearance-none cursor-pointer text-xs font-bold"
              >
                <option value={Language.AUTO}>Tự động (Theo văn bản gốc)</option>
                <option value={Language.VIETNAMESE}>Tiếng Việt</option>
                <option value={Language.ENGLISH}>Tiếng Anh</option>
                <option value={Language.KOREAN}>Tiếng Hàn</option>
                <option value={Language.JAPANESE}>Tiếng Nhật</option>
                <option value={Language.PORTUGUESE}>Tiếng Bồ Đào Nha</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-4">
              <label className="text-xs font-bold text-indigo-400 uppercase tracking-[0.2em]">
                1. Nhân vật & Xưng hô
              </label>
              <span className="text-[10px] text-gray-500 bg-gray-800 px-2 py-0.5 rounded italic">
                {activeRolesCount === 1 ? 'Chế độ nói một mình' : 'Chế độ đối thoại'}
              </span>
            </div>
            <div className="space-y-4">
              {state.roles.map(role => (
                <div key={role.id} className={`flex flex-col space-y-3 p-4 rounded-xl border transition-all ${
                  role.selected ? 'bg-gray-950/50 border-indigo-500 shadow-indigo-500/10' : 'bg-gray-950/20 border-gray-800 opacity-50'
                }`}>
                  <div className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={role.selected}
                      onChange={() => toggleRoleSelection(role.id)}
                      className="w-5 h-5 rounded border-gray-700 bg-gray-900 text-indigo-500 focus:ring-indigo-500 cursor-pointer"
                    />
                    <span className={`w-32 text-[10px] font-black px-3 py-1.5 rounded-full text-center uppercase ${
                      role.roleType === 'Host' ? 'bg-indigo-900/30 text-indigo-300' :
                      'bg-emerald-900/30 text-emerald-300'
                    }`}>
                      {role.roleType === 'Host' ? 'MC' : 'Bác Sĩ'}
                    </span>
                    <input
                      type="text"
                      value={role.name}
                      onChange={(e) => handleRoleNameChange(role.id, e.target.value)}
                      disabled={!role.selected}
                      className="flex-1 bg-transparent border-none focus:ring-0 text-white font-medium"
                      placeholder="Tên..."
                    />
                  </div>
                  {role.selected && (
                    <div className="flex items-center justify-between pl-8">
                      <div className="flex bg-gray-900 rounded-lg p-1">
                        <button onClick={() => handleGenderChange(role.id, 'Nam')} className={`px-4 py-1 rounded-md text-[9px] font-black transition-all ${role.gender === 'Nam' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' : 'text-gray-500'}`}>NAM</button>
                        <button onClick={() => handleGenderChange(role.id, 'Nữ')} className={`px-4 py-1 rounded-md text-[9px] font-black transition-all ${role.gender === 'Nữ' ? 'bg-pink-600 text-white shadow-lg shadow-pink-500/20' : 'text-gray-500'}`}>NỮ</button>
                      </div>
                      <span className="text-[9px] text-gray-600 italic">
                        {activeRolesCount === 1 ? 'Sẽ thuyết trình một mình' : (role.roleType === 'Host' ? 'Tự xưng tên' : 'Xưng Tôi')}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-indigo-400 mb-2 uppercase tracking-[0.2em]">
              2. Văn Bản Gốc
            </label>
            <textarea
              className="w-full h-80 bg-gray-950 border border-gray-800 rounded-2xl p-6 text-gray-300 placeholder-gray-700 focus:ring-2 focus:ring-indigo-500 resize-none font-mono text-sm leading-relaxed"
              placeholder="Dán nội dung truyện của bạn vào đây..."
              value={state.originalText}
              onChange={handleInputChange}
            />
          </div>

          <button
            onClick={generateScript}
            disabled={state.isGenerating || !state.originalText.trim()}
            className="w-full py-5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-black rounded-2xl shadow-xl transform transition-all active:scale-95 flex items-center justify-center space-x-3 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {state.isGenerating ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                <span>Đang xử lý {progress.current}/{progress.total}...</span>
              </>
            ) : (
              <span>BẮT ĐẦU CHẾ BIẾN PODCAST</span>
            )}
          </button>
        </div>

        {/* Right Side: Output */}
        <div className="lg:col-span-7 bg-gray-900/50 rounded-3xl border border-gray-800 shadow-2xl overflow-hidden flex flex-col h-[850px] backdrop-blur-sm relative">
          
          {state.isGenerating && (
             <div className="absolute inset-0 bg-gray-950/70 backdrop-blur-sm z-10 flex flex-col items-center justify-center space-y-4">
                <div className="w-64 h-2 bg-gray-800 rounded-full overflow-hidden">
                   <div 
                    className="h-full bg-indigo-500 transition-all duration-500" 
                    style={{ width: `${(progress.current / progress.total) * 100}%` }}
                   />
                </div>
                <p className="text-indigo-400 font-black text-xs uppercase tracking-widest animate-pulse">
                  Xử lý phần {progress.current} / {progress.total}
                </p>
                <p className="text-[10px] text-gray-500 italic max-w-xs text-center px-4">
                  {activeRolesCount === 1 ? 'Đang biên soạn bài thuyết trình độc thoại...' : 'Đang kết nối hội thoại đa nhân vật...'}
                </p>
             </div>
          )}

          <div className="p-6 bg-gray-800/30 border-b border-gray-800 flex justify-between items-center">
            <h2 className="text-xl font-black flex items-center tracking-tight uppercase">
              <span className="mr-3 text-2xl animate-pulse">📡</span> {activeRolesCount === 1 ? 'Solo Session' : 'Dialogue Studio'}
            </h2>
            {state.generatedScript.length > 0 && (
              <button
                onClick={handleCopy}
                className={`${copied ? 'bg-emerald-600' : 'bg-white hover:bg-gray-100'} text-gray-950 px-6 py-2.5 rounded-full text-xs font-black transition-all shadow-lg flex items-center space-x-2`}
              >
                {copied ? '✓ ĐÃ SAO CHÉP' : '📋 SAO CHÉP KỊCH BẢN'}
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-8 space-y-6 scrollbar-thin scrollbar-thumb-gray-800">
            {state.generatedScript.length === 0 && !state.isGenerating && (
              <div className="h-full flex flex-col items-center justify-center text-gray-700 opacity-20">
                <div className="text-8xl mb-4">{activeRolesCount === 1 ? '👤' : '🎙️'}</div>
                <p className="font-bold text-center tracking-widest uppercase text-xs">
                  {activeRolesCount === 1 ? 'Sẵn sàng cho bài độc thoại' : 'Đang chờ nội dung đối thoại'}
                </p>
              </div>
            )}

            {state.generatedScript.map((line, idx) => (
              <div key={idx} className={`flex ${line.roleType === 'Doctor' || line.roleType === 'Guest' ? 'flex-row-reverse space-x-reverse' : 'flex-row'} items-start space-x-4`}>
                <div className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center text-lg shadow-lg ${
                  line.roleType === 'Host' ? 'bg-indigo-600' : 'bg-emerald-600'
                }`}>
                  {line.roleType === 'Host' ? '🎤' : '👨‍⚕️'}
                </div>
                <div className={`flex-1 ${line.roleType === 'Doctor' || line.roleType === 'Guest' ? 'text-right' : 'text-left'}`}>
                  <p className="text-[10px] font-black text-gray-500 mb-1 uppercase tracking-widest">
                    {line.speaker}
                  </p>
                  <div className={`p-4 rounded-xl text-[14px] leading-relaxed border ${
                    line.roleType === 'Host' ? 'bg-indigo-900/10 border-indigo-500/20 text-indigo-50 shadow-inner' :
                    'bg-emerald-900/10 border-emerald-500/20 text-emerald-50 shadow-inner'
                  }`}>
                    {line.text}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
