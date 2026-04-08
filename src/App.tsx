import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Droplets, 
  Sun, 
  Trophy, 
  Zap, 
  Heart, 
  RefreshCcw, 
  Settings, 
  Store,
  Sparkles,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import { GameState, GrowthStage } from './types';
import { cn } from './lib/utils';

const STAGES: GrowthStage[] = ['Seed', 'Sprout', 'Seedling', 'Bud', 'Bloom', 'Golden'];
const EXP_PER_LEVEL = 100;
const DECAY_RATE = 0.05; // per frame/tick

const INITIAL_STATE: GameState = {
  id: 'player-1',
  name: '새싹이',
  stage: 'Seed',
  health: 100,
  water: 80,
  sunlight: 80,
  exp: 0,
  level: 1,
  lastUpdate: new Date().toISOString(),
  totalWatered: 0,
  totalSunlight: 0,
  unlockedSkins: ['default'],
};

export default function App() {
  const [game, setGame] = useState<GameState>(INITIAL_STATE);
  const [isInitialized, setIsInitialized] = useState(false);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  
  const requestRef = useRef<number>(null);
  const lastTimeRef = useRef<number>(null);

  // Load game
  useEffect(() => {
    const saved = localStorage.getItem('bloombuddy_game');
    if (saved) {
      setGame(JSON.parse(saved));
    }
    setIsInitialized(true);
  }, []);

  // Save game
  useEffect(() => {
    if (isInitialized) {
      localStorage.setItem('bloombuddy_game', JSON.stringify(game));
    }
  }, [game, isInitialized]);

  const showMessage = (msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage(null), 3000);
  };

  const checkGrowth = useCallback((currentExp: number, currentLevel: number) => {
    const nextLevel = Math.floor(currentExp / EXP_PER_LEVEL) + 1;
    if (nextLevel > currentLevel) {
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#4ade80', '#22c55e', '#facc15']
      });
      setShowLevelUp(true);
      setTimeout(() => setShowLevelUp(false), 3000);
      
      // Update stage based on level
      let newStage: GrowthStage = 'Seed';
      if (nextLevel >= 20) newStage = 'Golden';
      else if (nextLevel >= 15) newStage = 'Bloom';
      else if (nextLevel >= 10) newStage = 'Bud';
      else if (nextLevel >= 5) newStage = 'Seedling';
      else if (nextLevel >= 2) newStage = 'Sprout';
      
      return { level: nextLevel, stage: newStage };
    }
    return null;
  }, []);

  const updateGame = useCallback((time: number) => {
    if (lastTimeRef.current !== undefined) {
      const deltaTime = (time - lastTimeRef.current) / 1000;
      
      setGame(prev => {
        const waterDecay = DECAY_RATE * deltaTime * 2;
        const sunDecay = DECAY_RATE * deltaTime * 1.5;
        
        const newWater = Math.max(0, prev.water - waterDecay);
        const newSun = Math.max(0, prev.sunlight - sunDecay);
        
        // Health logic
        let healthChange = 0;
        if (newWater < 20 || newSun < 20) healthChange = -1 * deltaTime;
        else if (newWater > 40 && newSun > 40) healthChange = 0.5 * deltaTime;
        
        const newHealth = Math.min(100, Math.max(0, prev.health + healthChange));
        
        // Passive EXP if healthy
        let expGain = 0;
        if (newHealth > 80) expGain = 0.1 * deltaTime;
        
        const growth = checkGrowth(prev.exp + expGain, prev.level);
        
        return {
          ...prev,
          water: newWater,
          sunlight: newSun,
          health: newHealth,
          exp: prev.exp + expGain,
          level: growth?.level ?? prev.level,
          stage: growth?.stage ?? prev.stage,
          lastUpdate: new Date().toISOString()
        };
      });
    }
    lastTimeRef.current = time;
    requestRef.current = requestAnimationFrame(updateGame);
  }, [checkGrowth]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(updateGame);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [updateGame]);

  const handleWater = () => {
    if (game.water >= 100) {
      showMessage("이미 물이 충분해요!");
      return;
    }
    setGame(prev => ({
      ...prev,
      water: Math.min(100, prev.water + 15),
      exp: prev.exp + 5,
      totalWatered: prev.totalWatered + 1
    }));
    showMessage("시원한 물을 주었습니다! 💧");
  };

  const handleSun = () => {
    if (game.sunlight >= 100) {
      showMessage("햇빛이 이미 충분해요!");
      return;
    }
    setGame(prev => ({
      ...prev,
      sunlight: Math.min(100, prev.sunlight + 15),
      exp: prev.exp + 5,
      totalSunlight: prev.totalSunlight + 1
    }));
    showMessage("따뜻한 햇살을 쬐어주었습니다! ☀️");
  };

  const resetGame = () => {
    if (confirm("정말 처음부터 다시 시작할까요? 모든 성장이 초기화됩니다.")) {
      setGame(INITIAL_STATE);
      localStorage.removeItem('bloombuddy_game');
    }
  };

  return (
    <div className="min-h-screen bg-[#F0FDF4] text-slate-800 font-sans overflow-hidden flex flex-col">
      {/* HUD Top */}
      <header className="p-6 flex justify-between items-start z-10">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="bg-white px-4 py-1 rounded-full shadow-sm border border-green-100 flex items-center gap-2">
              <span className="text-xs font-bold text-green-600 uppercase tracking-wider">LV.</span>
              <span className="text-lg font-black text-green-700">{game.level}</span>
            </div>
            <h1 className="text-xl font-bold text-slate-700">{game.name}</h1>
          </div>
          <div className="w-48 h-2 bg-white rounded-full overflow-hidden border border-green-100">
            <motion.div 
              className="h-full bg-yellow-400"
              initial={{ width: 0 }}
              animate={{ width: `${(game.exp % EXP_PER_LEVEL)}%` }}
            />
          </div>
        </div>
        
        <div className="flex gap-2">
          <button onClick={resetGame} className="p-2 bg-white rounded-xl shadow-sm border border-slate-100 text-slate-400 hover:text-red-500 transition-colors">
            <RefreshCcw size={20} />
          </button>
          <button className="p-2 bg-white rounded-xl shadow-sm border border-slate-100 text-slate-400">
            <Settings size={20} />
          </button>
        </div>
      </header>

      {/* Main Game Area */}
      <main className="flex-1 relative flex flex-col items-center justify-center p-6">
        {/* Background Elements */}
        <div className="absolute inset-0 pointer-events-none opacity-20">
          <div className="absolute top-20 left-10 w-32 h-32 bg-yellow-200 rounded-full blur-3xl" />
          <div className="absolute bottom-40 right-10 w-64 h-64 bg-green-200 rounded-full blur-3xl" />
        </div>

        {/* Message Toast */}
        <AnimatePresence>
          {message && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="absolute top-32 bg-white/90 backdrop-blur-md px-6 py-3 rounded-2xl shadow-xl border border-green-100 text-green-700 font-bold z-20"
            >
              {message}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Level Up Banner */}
        <AnimatePresence>
          {showLevelUp && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.5 }}
              className="absolute z-30 flex flex-col items-center"
            >
              <div className="bg-yellow-400 text-white px-8 py-4 rounded-3xl shadow-2xl flex flex-col items-center gap-2">
                <Sparkles className="animate-pulse" />
                <h2 className="text-3xl font-black italic">LEVEL UP!</h2>
                <p className="font-bold">성장 단계: {game.stage}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* The Plant */}
        <div className="relative w-64 h-64 flex items-center justify-center">
          <PlantVisual stage={game.stage} health={game.health} />
          
          {/* Shadow */}
          <div className="absolute bottom-0 w-32 h-4 bg-black/5 rounded-full blur-md" />
        </div>

        {/* Stats Floating */}
        <div className="mt-12 grid grid-cols-3 gap-8 w-full max-w-sm">
          <StatIndicator icon={<Heart className="text-red-500" />} value={game.health} label="체력" color="bg-red-500" />
          <StatIndicator icon={<Droplets className="text-blue-500" />} value={game.water} label="수분" color="bg-blue-500" />
          <StatIndicator icon={<Sun className="text-yellow-500" />} value={game.sunlight} label="햇빛" color="bg-yellow-500" />
        </div>
      </main>

      {/* Controls Bottom */}
      <footer className="p-8 bg-white/50 backdrop-blur-xl border-t border-green-100 rounded-t-[40px] shadow-2xl z-10">
        <div className="flex justify-center gap-6 max-w-md mx-auto">
          <GameButton 
            onClick={handleWater} 
            icon={<Droplets size={28} />} 
            label="물 주기" 
            color="bg-blue-500"
            subLabel="+15% 수분"
          />
          <GameButton 
            onClick={handleSun} 
            icon={<Sun size={28} />} 
            label="광합성" 
            color="bg-yellow-500"
            subLabel="+15% 햇빛"
          />
          <GameButton 
            onClick={() => showMessage("상점은 준비 중입니다! 🔜")} 
            icon={<Store size={28} />} 
            label="상점" 
            color="bg-purple-500"
            subLabel="아이템 구매"
          />
        </div>
      </footer>
    </div>
  );
}

function StatIndicator({ icon, value, label, color }: { icon: React.ReactNode, value: number, label: string, color: string }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="bg-white p-3 rounded-2xl shadow-sm border border-slate-100">
        {icon}
      </div>
      <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
        <motion.div 
          className={cn("h-full", color)}
          animate={{ width: `${value}%` }}
        />
      </div>
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{label}</span>
    </div>
  );
}

function GameButton({ onClick, icon, label, color, subLabel }: { onClick: () => void, icon: React.ReactNode, label: string, color: string, subLabel: string }) {
  return (
    <button 
      onClick={onClick}
      className="group flex flex-col items-center gap-2 flex-1"
    >
      <div className={cn(
        "w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-lg transition-all active:scale-90 group-hover:scale-105",
        color
      )}>
        {icon}
      </div>
      <div className="text-center">
        <p className="text-sm font-bold text-slate-700">{label}</p>
        <p className="text-[10px] text-slate-400 font-medium">{subLabel}</p>
      </div>
    </button>
  );
}

function PlantVisual({ stage, health }: { stage: GrowthStage, health: number }) {
  const isSad = health < 30;
  
  const renderPlant = () => {
    switch (stage) {
      case 'Seed':
        return (
          <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }}>
            <circle cx="100" cy="150" r="15" fill="#78350f" />
            <path d="M100 135 Q105 125 110 135" stroke="#4ade80" strokeWidth="3" fill="none" />
          </motion.g>
        );
      case 'Sprout':
        return (
          <motion.g initial={{ scale: 0.8 }} animate={{ scale: 1 }}>
            <path d="M100 160 L100 130" stroke="#4ade80" strokeWidth="6" strokeLinecap="round" />
            <path d="M100 135 Q120 120 115 140" fill="#22c55e" />
            <path d="M100 135 Q80 120 85 140" fill="#22c55e" />
          </motion.g>
        );
      case 'Seedling':
        return (
          <motion.g>
            <path d="M100 160 L100 110" stroke="#16a34a" strokeWidth="8" strokeLinecap="round" />
            <path d="M100 140 Q130 120 120 150" fill="#22c55e" />
            <path d="M100 130 Q70 110 80 140" fill="#22c55e" />
            <path d="M100 115 Q120 100 110 120" fill="#4ade80" />
          </motion.g>
        );
      case 'Bud':
        return (
          <motion.g>
            <path d="M100 160 L100 100" stroke="#16a34a" strokeWidth="10" strokeLinecap="round" />
            <circle cx="100" cy="90" r="15" fill="#f472b6" />
            <path d="M100 100 Q115 90 100 80 Q85 90 100 100" fill="#ec4899" />
          </motion.g>
        );
      case 'Bloom':
        return (
          <motion.g>
            <path d="M100 160 L100 100" stroke="#16a34a" strokeWidth="10" strokeLinecap="round" />
            {/* Petals */}
            {[0, 60, 120, 180, 240, 300].map(deg => (
              <motion.path 
                key={deg}
                d="M100 90 Q120 60 100 40 Q80 60 100 90" 
                fill="#f472b6"
                transform={`rotate(${deg} 100 90)`}
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 2, repeat: Infinity, delay: deg/100 }}
              />
            ))}
            <circle cx="100" cy="90" r="12" fill="#facc15" />
          </motion.g>
        );
      case 'Golden':
        return (
          <motion.g>
            <path d="M100 160 L100 100" stroke="#b45309" strokeWidth="10" strokeLinecap="round" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map(deg => (
              <motion.path 
                key={deg}
                d="M100 90 Q130 50 100 20 Q70 50 100 90" 
                fill="#fbbf24"
                transform={`rotate(${deg} 100 90)`}
                animate={{ 
                  scale: [1, 1.1, 1],
                  fill: ['#fbbf24', '#fef3c7', '#fbbf24']
                }}
                transition={{ duration: 1.5, repeat: Infinity, delay: deg/100 }}
              />
            ))}
            <circle cx="100" cy="90" r="15" fill="#f59e0b" />
          </motion.g>
        );
    }
  };

  return (
    <motion.svg 
      viewBox="0 0 200 200" 
      className={cn("w-full h-full drop-shadow-2xl", isSad && "grayscale opacity-70")}
      animate={isSad ? { x: [-1, 1, -1] } : { y: [0, -5, 0] }}
      transition={isSad ? { duration: 0.1, repeat: Infinity } : { duration: 4, repeat: Infinity, ease: "easeInOut" }}
    >
      {/* Pot */}
      <path d="M60 160 L140 160 L130 190 L70 190 Z" fill="#d4d4d8" />
      <rect x="55" y="155" width="90" height="8" rx="4" fill="#a1a1aa" />
      
      {/* Plant */}
      {renderPlant()}

      {/* Eyes if healthy */}
      {!isSad && (
        <g>
          <circle cx="90" cy="110" r="2" fill="#1e293b" />
          <circle cx="110" cy="110" r="2" fill="#1e293b" />
          <path d="M95 118 Q100 122 105 118" stroke="#1e293b" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        </g>
      )}
      
      {/* Eyes if sad */}
      {isSad && (
        <g>
          <path d="M85 112 L95 108" stroke="#1e293b" strokeWidth="2" />
          <path d="M105 108 L115 112" stroke="#1e293b" strokeWidth="2" />
          <path d="M95 122 Q100 118 105 122" stroke="#1e293b" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        </g>
      )}
    </motion.svg>
  );
}
