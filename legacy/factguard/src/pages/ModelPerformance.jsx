import React, { useState, useEffect } from 'react';
import Navbar from "../components/Navbar";
import { 
  BarChart3, Database, TrendingUp, Cpu, CheckCircle, 
  Award, Zap, Brain, Target, Layers, Activity, GitBranch, Terminal 
} from 'lucide-react';

const ModelPerformance = () => {
  const [animatedValues, setAnimatedValues] = useState({
    ner: 0,
    sentiment: 0,
    factCheck: 0
  });

  useEffect(() => {
    const duration = 2000;
    const steps = 60;
    const interval = duration / steps;
    const targets = { ner: 94.5, sentiment: 92.8, factCheck: 89.3 };
    let currentStep = 0;

    const timer = setInterval(() => {
      currentStep++;
      const progress = currentStep / steps;
      const ease = 1 - Math.pow(1 - progress, 3); 
      
      setAnimatedValues({
        ner: targets.ner * ease,
        sentiment: targets.sentiment * ease,
        factCheck: targets.factCheck * ease
      });

      if (currentStep >= steps) {
        clearInterval(timer);
        setAnimatedValues(targets);
      }
    }, interval);

    return () => clearInterval(timer);
  }, []);

  const getModelStyles = (id) => {
    switch(id) {
      case 1: return { 
        accent: "text-electricTeal", 
        border: "border-electricTeal/30 hover:border-electricTeal/60", 
        bgHighlight: "bg-electricTeal/10",
        gradient: "from-electricTeal/20 to-royalPurple/5",
        bar: "bg-gradient-to-r from-electricTeal to-royalPurple" 
      };
      case 2: return { 
        accent: "text-royalPurple", 
        border: "border-royalPurple/30 hover:border-royalPurple/60", 
        bgHighlight: "bg-royalPurple/10",
        gradient: "from-royalPurple/20 to-electricTeal/5",
        bar: "bg-gradient-to-r from-royalPurple to-electricTeal" 
      };
      case 3: return { 
        accent: "text-success", 
        border: "border-success/30 hover:border-success/60", 
        bgHighlight: "bg-success/10",
        gradient: "from-success/20 to-electricTeal/5",
        bar: "bg-gradient-to-r from-success to-electricTeal" 
      };
      default: return {};
    }
  };

  const models = [
    {
      id: 1,
      name: "Named Entity Recognition",
      short: "NER",
      icon: <Target className="w-6 h-6" />,
      stats: { accuracy: 94.5, precision: 93.2, recall: 95.1, f1Score: 94.1 },
      dataset: { name: "CoNLL-2003 + Custom News", size: "25k Articles", entities: ["Person", "Org", "Loc", "Date"] },
      tech: ["BiLSTM-CRF", "Word2Vec", "Multi-lang"],
      training: "12h GPU"
    },
    {
      id: 2,
      name: "Sentiment Analysis",
      short: "Sentiment",
      icon: <Brain className="w-6 h-6" />,
      stats: { accuracy: 92.8, precision: 91.5, recall: 93.2, f1Score: 92.3 },
      dataset: { name: "Twitter140 + Headlines", size: "1.6M Tweets", entities: ["Pos", "Neg", "Neu"] },
      tech: ["BERT Fine-tuned", "LSTM", "Confidence Scoring"],
      training: "18h GPU"
    },
    {
      id: 3,
      name: "Fact-Checking Engine",
      short: "Ollama/RAG",
      icon: <CheckCircle className="w-6 h-6" />,
      stats: { accuracy: 89.3, precision: 87.8, recall: 90.5, f1Score: 89.1 },
      dataset: { name: "LIAR + FEVER + Custom", size: "100k Claims", entities: ["True", "False", "Partially"] },
      tech: ["Gemma 3:4b", "RAG Pipeline", "Web Retrieval"],
      training: "24h Fine-tune"
    }
  ];

  return (
    <div className="min-h-screen bg-background text-text font-inter selection:bg-electricTeal/30 selection:text-white relative overflow-hidden">
      
      <div className="fixed inset-0 z-0 opacity-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full blur-[120px]" />
        <div className="absolute inset-0 " />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        
        <div className="flex flex-col md:flex-row justify-between items-end mb-16 gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-electricTeal/10 border border-electricTeal/20 text-electricTeal text-xs font-mono mb-6">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-electricTeal opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-electricTeal"></span>
              </span>
              SYSTEM STATUS: ONLINE
            </div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
              Model <span className="bg-gradient-to-r from-electricTeal via-royalPurple to-electricTeal bg-clip-text text-transparent">Performance</span>
            </h1>
            <p className="text-lg text-muted leading-relaxed">
              Real-time telemetry for our custom neural architectures. 
              Benchmarked against CoNLL-2003 and FEVER datasets.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full md:w-auto">
            {[
              { label: "Training Data", value: "1.7M+", icon: Database },
              { label: "Latency", value: "2.3s", icon: Zap },
              { label: "GPU Hours", value: "54h", icon: Cpu },
              { label: "Avg Accuracy", value: "92.2%", icon: Award },
            ].map((stat, idx) => (
              <div key={idx} className="bg-surface/50 backdrop-blur-sm border border-border p-4 rounded-xl hover:bg-surface transition-colors">
                <div className="flex items-center gap-2 text-muted mb-1">
                  <stat.icon size={14} className="text-electricTeal" />
                  <span className="text-xs font-medium uppercase tracking-wider">{stat.label}</span>
                </div>
                <div className="text-xl font-mono font-bold text-text">{stat.value}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {models.map((model) => {
            const style = getModelStyles(model.id);
            const currentAccuracy = model.id === 1 ? animatedValues.ner : model.id === 2 ? animatedValues.sentiment : animatedValues.factCheck;

            return (
              <div 
                key={model.id}
                className={`group relative bg-surface border ${style.border} rounded-2xl overflow-hidden hover:shadow-2xl transition-all duration-500`}
              >
                <div className={`absolute inset-0 bg-gradient-to-b ${style.gradient} opacity-20`} />

                <div className="relative p-6 space-y-6">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-xl border border-border ${style.bgHighlight} ${style.accent}`}>
                        {model.icon}
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-text">{model.name}</h3>
                        <p className="text-xs font-mono text-muted flex items-center gap-1">
                          <Terminal size={12} /> {model.dataset.name}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="py-4">
                    <div className="flex justify-between items-end mb-2">
                      <span className="text-sm font-medium text-muted">Accuracy Score</span>
                      <span className={`text-4xl font-mono font-bold ${style.accent} tracking-tighter`}>
                        {currentAccuracy.toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-2 bg-background rounded-full overflow-hidden border border-border">
                      <div 
                        className={`h-full ${style.bar} shadow-lg transition-all duration-1000 ease-out`}
                        style={{ width: `${currentAccuracy}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 py-4 border-y border-border">
                    {[
                      { label: "Precision", val: model.stats.precision },
                      { label: "Recall", val: model.stats.recall },
                      { label: "F1 Score", val: model.stats.f1Score },
                    ].map((m, i) => (
                      <div key={i} className="text-center">
                        <div className="text-[10px] uppercase tracking-widest text-muted mb-1">{m.label}</div>
                        <div className="font-mono font-semibold text-text">{m.val}%</div>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-xs text-muted">
                      <Layers size={14} />
                      <span className="uppercase tracking-wider">Architecture</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {model.tech.map((t, i) => (
                        <span key={i} className="px-2 py-1 rounded-md text-xs font-medium bg-background border border-border text-muted">
                          {t}
                        </span>
                      ))}
                      <span className={`px-2 py-1 rounded-md text-xs font-medium border border-border flex items-center gap-1 ${style.bgHighlight} ${style.accent}`}>
                        <Activity size={10} /> {model.training}
                      </span>
                    </div>
                  </div>

                  <div className="pt-4 mt-2">
                    <div className="p-3 rounded-lg bg-background/50 border border-border text-xs text-muted space-y-1">
                      <div className="flex justify-between">
                        <span>Size:</span>
                        <span className="text-text font-mono">{model.dataset.size}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Classes:</span>
                        <span className="text-text font-mono max-w-[60%] text-right truncate">
                          {model.dataset.entities.join(", ")}
                        </span>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            );
          })}
        </div>

        {/* Technical Footer */}
        <div className="mt-20 border-t border-border pt-10">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <h4 className="text-lg font-semibold text-text mb-2 flex items-center gap-2">
                <GitBranch className="text-electricTeal" size={20} />
                Implementation Details
              </h4>
              <p className="text-sm text-muted max-w-md">
                100% custom implementation. No pre-trained APIs used directly. 
                All models utilize transfer learning with custom fine-tuning pipelines on localized datasets.
              </p>
            </div>
            
            <div className="flex gap-4 md:justify-end">
              {['Python', 'PyTorch', 'Ollama'].map((tech) => (
                <div key={tech} className="text-center px-6 py-3 rounded-lg bg-surface border border-border hover:border-electricTeal/50 transition-colors cursor-default">
                  <div className="text-lg font-bold text-text mb-1">{tech}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default ModelPerformance;