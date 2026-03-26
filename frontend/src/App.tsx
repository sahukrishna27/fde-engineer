import { useState, useEffect, useRef, useCallback } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import axios from 'axios';
import { Send, Bot, User, Loader2, Database } from 'lucide-react';

const API_BASE = 'http://localhost:8000/api';

function App() {
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  const [messages, setMessages] = useState([{ role: 'assistant', text: 'Hello! I am your SAP Order-to-Cash Data Analyst. How can I help you explore the data today?' }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const graphRef = useRef<any>(null);

  useEffect(() => {
    // Fetch initial graph data
    axios.get(`${API_BASE}/graph`)
      .then(res => setGraphData(res.data))
      .catch(err => console.error("Error loading graph:", err));
  }, []);

  const handleSend = async () => {
    if (!input.trim()) return;
    
    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setLoading(true);
    
    try {
      const res = await axios.post(`${API_BASE}/chat`, { message: userMsg });
      setMessages(prev => [...prev, { role: 'assistant', text: res.data.reply }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', text: 'Sorry, there was an error communicating with the backend.' }]);
    } finally {
      setLoading(false);
    }
  };

  const handleNodeClick = useCallback((node: any) => {
    // Center the graph on the node
    if (graphRef.current) {
      // @ts-ignore
      graphRef.current.centerAt(node.x, node.y, 1000);
      // @ts-ignore
      graphRef.current.zoom(8, 2000);
    }
  }, []);

  return (
    <div className="relative w-screen h-screen bg-black overflow-hidden flex">
      {/* Background Graph Map */}
      <div className="absolute inset-0 z-0">
        <ForceGraph2D
          ref={graphRef}
          graphData={graphData}
          nodeLabel="label"
          nodeColor={(node: any) => node.group === 'Customer' ? '#3b82f6' : '#8b5cf6'}
          linkColor={() => 'rgba(255, 255, 255, 0.2)'}
          backgroundColor="#0a0a0a"
          onNodeClick={handleNodeClick}
          nodeRelSize={6}
          linkWidth={1.5}
          linkDirectionalParticles={2}
          linkDirectionalParticleSpeed={0.005}
        />
      </div>

      {/* Header Overlay */}
      <div className="absolute top-0 left-0 p-6 z-10 pointer-events-none">
        <h1 className="text-3xl font-bold text-white flex items-center gap-3 drop-shadow-md">
          <Database className="w-8 h-8 text-primary" />
          SAP O2C Explorer
        </h1>
        <p className="text-gray-400 mt-2 text-sm max-w-sm drop-shadow flex flex-col gap-1">
          <span>Interactive graph visualization and AI intelligence.</span>
        </p>
      </div>

      {/* Floating Chat Panel */}
      <div className="absolute top-6 right-6 bottom-6 w-96 rounded-2xl glass flex flex-col z-10 shadow-2xl border border-white/10 overflow-hidden">
        {/* Chat Header */}
        <div className="p-4 border-b border-white/10 bg-white/5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-accent" />
            <h2 className="font-semibold text-white">AI Assistant</h2>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-500/10 text-green-400 text-xs font-medium border border-green-500/20">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
            Online
          </div>
        </div>

        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 custom-scrollbar bg-black/20">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.role === 'user' ? 'bg-primary/20 text-primary' : 'bg-accent/20 text-accent'}`}>
                {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
              </div>
              <div className={`px-4 py-3 rounded-2xl max-w-[80%] text-sm leading-relaxed whitespace-pre-wrap ${msg.role === 'user' ? 'bg-primary text-white rounded-tr-sm' : 'bg-white/10 text-gray-200 border border-white/5 rounded-tl-sm'}`}>
                {msg.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-accent/20 text-accent flex items-center justify-center flex-shrink-0">
                <Bot size={16} />
              </div>
              <div className="px-4 py-3 rounded-2xl bg-white/10 text-gray-400 border border-white/5 rounded-tl-sm flex items-center gap-2">
                <Loader2 size={14} className="animate-spin" />
                Analyzing data...
              </div>
            </div>
          )}
        </div>

        {/* Chat Input */}
        <div className="p-4 border-t border-white/10 bg-white/5 relative">
          <div className="relative">
            <textarea
              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 pr-12 text-sm text-white focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 resize-none custom-scrollbar transition-all placeholder:text-gray-500"
              rows={2}
              placeholder="Ask a question about the data..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
            />
            <button
              onClick={handleSend}
              disabled={loading || !input.trim()}
              className="absolute right-3 bottom-3 p-2 rounded-lg bg-primary hover:bg-blue-400 text-white disabled:opacity-50 disabled:hover:bg-primary transition-colors focus:outline-none"
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
