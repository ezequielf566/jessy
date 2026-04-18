import React, { useState, useRef, useEffect, useMemo, memo } from "react";
import { QRCodeCanvas } from 'qrcode.react';
import { GoogleGenAI, Type } from "@google/genai";
import { motion, AnimatePresence } from "motion/react";
import { Heart, Camera, Music, Send, Loader2, ArrowLeft, Share2, ChevronLeft, ChevronRight, MailOpen, Gift, Calendar, Star, Dices, MapPin, Ticket, Video, Search, Play, Pause, Feather, Clock, Lock, Eye, RefreshCw, Upload, Plus, Trash2, X, KeyRound, Flower, LogOut, LogIn, Database, Wand2, Palette, Brush } from "lucide-react";
import confetti from "canvas-confetti";
import imageCompression from "browser-image-compression";
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile, toBlobURL } from "@ffmpeg/util";
import type { CapsuleData, TriggerType } from "./types";
import { auth, db, storage, signInWithGoogle, logout, handleFirestoreError, OperationType } from "./firebase";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc, setDoc, collection, serverTimestamp, query, where, getDocs, deleteDoc, orderBy, limit } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";

const triggers: TriggerType[] = [
  "Romance",
  "Pedido",
  "Amizade",
  "Mãe",
];

const zodiacSigns = [
  "Áries", "Touro", "Gêmeos", "Câncer", "Leão", "Virgem",
  "Libra", "Escorpião", "Sagitário", "Capricórnio", "Aquário", "Peixes"
];

const Countdown = memo(({ startDate, prefix, suffix }: { startDate: string, prefix: string, suffix: string }) => {
  const [time, setTime] = useState({ years: 0, days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    if (!startDate) return;
    
    // Parse the date string correctly, assuming it's YYYY-MM-DD
    const [year, month, day] = startDate.split('-').map(Number);
    const start = new Date(year, month - 1, day).getTime();
    
    const update = () => {
      const now = new Date().getTime();
      const diff = now - start;
      if (diff < 0) return;

      const years = Math.floor(diff / (1000 * 60 * 60 * 24 * 365));
      const days = Math.floor((diff % (1000 * 60 * 60 * 24 * 365)) / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTime({ years, days, hours, minutes, seconds });
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [startDate]);

  if (!startDate) return null;

  return (
    <motion.div 
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-black/40 backdrop-blur-md p-6 sm:p-8 rounded-[2rem] shadow-2xl text-center my-8 mx-4 sm:mx-6 border border-white/20"
    >
      <p className="text-xs sm:text-sm font-medium uppercase tracking-widest mb-4 px-2 opacity-80" style={{ color: 'inherit' }}>{prefix}</p>
      <div className="flex justify-center gap-4 sm:gap-6 text-3xl sm:text-4xl font-mono font-bold" style={{ color: 'inherit' }}>
        {time.years > 0 && (
          <div className="flex flex-col items-center">
            <span className="drop-shadow-lg" style={{ color: 'inherit' }}>{time.years}</span>
            <span className="text-[10px] sm:text-xs mt-1 uppercase tracking-wider font-sans font-medium opacity-70" style={{ color: 'inherit' }}>Anos</span>
          </div>
        )}
        <div className="flex flex-col items-center">
          <span className="drop-shadow-lg" style={{ color: 'inherit' }}>{time.days}</span>
          <span className="text-[10px] sm:text-xs mt-1 uppercase tracking-wider font-sans font-medium opacity-70" style={{ color: 'inherit' }}>Dias</span>
        </div>
        <div className="flex flex-col items-center">
          <span className="drop-shadow-lg" style={{ color: 'inherit' }}>{time.hours.toString().padStart(2, '0')}</span>
          <span className="text-[10px] sm:text-xs mt-1 uppercase tracking-wider font-sans font-medium opacity-70" style={{ color: 'inherit' }}>Hrs</span>
        </div>
        <div className="flex flex-col items-center">
          <span className="drop-shadow-lg" style={{ color: 'inherit' }}>{time.minutes.toString().padStart(2, '0')}</span>
          <span className="text-[10px] sm:text-xs mt-1 uppercase tracking-wider font-sans font-medium opacity-70" style={{ color: 'inherit' }}>Min</span>
        </div>
        <div className="flex flex-col items-center">
          <span className="drop-shadow-lg" style={{ color: 'inherit' }}>{time.seconds.toString().padStart(2, '0')}</span>
          <span className="text-[10px] sm:text-xs mt-1 uppercase tracking-wider font-sans font-medium opacity-70" style={{ color: 'inherit' }}>Seg</span>
        </div>
      </div>
      <p className="text-sm font-medium italic mt-4 opacity-80" style={{ color: 'inherit' }}>"{suffix}"</p>
    </motion.div>
  );
});

const Roulette = memo(({ trigger, objective, templates }: { trigger?: string, objective?: string, templates?: any[] }) => {
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  
  const defaultOptions = ["Ir ao Cinema", "Jantar Romântico", "Piquenique", "Noite de Jogos", "Viagem Surpresa", "Massagem", "Cozinhar Juntos", "Observar as Estrelas"];
  const friendshipOptions = [
    "Ir ao Cinema", 
    "Noite de Pizza", 
    "Jogar Videogame", 
    "Passeio no Parque", 
    "Viagem de Bate-Volta", 
    "Noite de Jogos de Tabuleiro", 
    "Cozinhar Juntos", 
    "Fazer uma Trilha",
    "Ir a um Show",
    "Dia de Praia/Piscina",
    "Maratona de Séries",
    "Ir a um Museu"
  ];
  
  const motherOptions = [
    "Almoço em Família", 
    "Dia de Spa", 
    "Maratona de Filmes", 
    "Cozinhar Juntos", 
    "Passeio no Parque", 
    "Café da Tarde Especial", 
    "Viagem em Família", 
    "Noite de Jogos",
    "Fazer um Piquenique",
    "Visitar um Lugar Especial",
    "Dia de Compras",
    "Workshop de Artesanato"
  ];

  const wifeOptions = [
    "Jantar à Luz de Velas",
    "Noite de Cinema em Casa",
    "Passeio Romântico",
    "Dia de Descanso Total",
    "Massagem Relaxante",
    "Cozinhar o Prato Favorito dela",
    "Viagem Surpresa a Dois",
    "Piquenique no Pôr do Sol",
    "Café da Manhã na Cama",
    "Noite de Vinhos e Queijos",
    "Renovação de Votos Simbólica",
    "Book Fotográfico do Casal"
  ];
  
  const template = templates?.find(t => t.category === trigger);
  const options = template?.options || (
                  trigger === "Amizade" ? friendshipOptions : 
                  (trigger === "Mãe" && objective === "Homenagem Especial (Esposa)") ? wifeOptions :
                  trigger === "Mãe" ? motherOptions : 
                  defaultOptions);

  const playSound = () => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.05);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    } catch (e) {
      console.error("Audio playback failed", e);
    }
  };

  const spin = () => {
    if (spinning) return;
    setSpinning(true);
    setResult(null);
    let spins = 0;
    const maxSpins = 30;
    
    const spinInterval = setInterval(() => {
      playSound();
      setResult(options[Math.floor(Math.random() * options.length)]);
      spins++;
      
      if (spins >= maxSpins) {
        clearInterval(spinInterval);
        setSpinning(false);
        const finalResult = options[Math.floor(Math.random() * options.length)];
        setResult(finalResult);
        
        // Fireworks
        const duration = 3000;
        const end = Date.now() + duration;

        const frame = () => {
          confetti({
            particleCount: 5,
            angle: 60,
            spread: 55,
            origin: { x: 0 },
            colors: ['#f43f5e', '#ec4899', '#8b5cf6']
          });
          confetti({
            particleCount: 5,
            angle: 120,
            spread: 55,
            origin: { x: 1 },
            colors: ['#f43f5e', '#ec4899', '#8b5cf6']
          });

          if (Date.now() < end) {
            requestAnimationFrame(frame);
          }
        };
        frame();
      }
    }, 80); // Fast spin
  };

  return (
    <section className="mx-auto max-w-md px-6 py-12 text-center">
      <div className="rounded-[2.5rem] bg-white/10 p-8 shadow-2xl border border-white/20 backdrop-blur-md">
        <div className="mb-6 flex justify-center">
          <div className="rounded-full bg-white/20 p-4 border border-white/30" style={{ color: "inherit" }}>
            <Dices className="h-8 w-8" />
          </div>
        </div>
        <h3 className="mb-2 font-serif text-3xl font-bold drop-shadow-sm" style={{ color: "inherit" }}>
          {trigger === "Amizade" ? "Roleta de Rolês" : trigger === "Mãe" ? "Momentos em Família" : "Roleta do Romance"}
        </h3>
        <p className="mb-8 opacity-80" style={{ color: "inherit" }}>
          {trigger === "Amizade" ? "Deixe o destino escolher o próximo rolê perfeito." : trigger === "Mãe" ? "Deixe o destino escolher o próximo momento especial." : "Deixe o destino escolher o próximo date perfeito."}
        </p>
        
        <div className="relative mb-8 flex h-24 items-center justify-center overflow-hidden rounded-2xl bg-white/5 border border-white/10 shadow-inner">
          <AnimatePresence mode="popLayout">
            <motion.div
              key={result || "spin"}
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -50, opacity: 0 }}
              transition={{ duration: 0.1 }}
              className="absolute text-2xl font-bold drop-shadow-sm"
              style={{ color: "inherit" }}
            >
              {result || "O que vamos fazer?"}
            </motion.div>
          </AnimatePresence>
        </div>
        
        <button
          onClick={spin}
          disabled={spinning}
          className="w-full rounded-full bg-white/20 py-4 text-lg font-bold shadow-lg transition-all hover:scale-105 hover:bg-white/30 active:scale-95 disabled:opacity-50 disabled:hover:scale-100 border border-white/20 backdrop-blur-md"
          style={{ color: "inherit" }}
        >
          {spinning ? "Girando..." : "Girar a Roleta"}
        </button>
      </div>
    </section>
  );
});

const Constellation = memo(({ text, signo1, signo2, trigger }: { text: string, signo1: string, signo2: string, trigger?: string }) => {
  return (
    <section className="mx-auto max-w-3xl px-6 py-12">
      <div className="relative overflow-hidden rounded-[2.5rem] bg-black/40 p-10 shadow-2xl text-center border border-white/20 backdrop-blur-md">
        {/* Starry background */}
        <div className="absolute inset-0 opacity-60">
          {Array.from({ length: 60 }).map((_, i) => (
            <div
              key={i}
              className="absolute rounded-full bg-white"
              style={{
                width: Math.random() * 3 + 'px',
                height: Math.random() * 3 + 'px',
                top: Math.random() * 100 + '%',
                left: Math.random() * 100 + '%',
                animation: `twinkle ${Math.random() * 4 + 2}s infinite alternate`,
                opacity: Math.random() * 0.8 + 0.2
              }}
            />
          ))}
        </div>
        
        <div className="relative z-10 flex flex-col items-center">
          <Star className="mb-4 h-10 w-10 drop-shadow-lg" style={{ color: 'inherit' }} />
          <h3 className="mb-2 font-serif text-4xl font-bold drop-shadow-sm" style={{ color: 'inherit' }}>
            {trigger === "Amizade" ? "Sintonia de Amigos" : trigger === "Mãe" ? "Amor de Mãe" : "Conexão Astral"}
          </h3>
          <div className="mb-8 flex items-center gap-4">
            <span className="rounded-full bg-white/10 px-4 py-1 text-sm font-medium uppercase tracking-widest border border-white/20 backdrop-blur-sm" style={{ color: 'inherit' }}>{signo1}</span>
            <span className="opacity-70" style={{ color: 'inherit' }}>&</span>
            <span className="rounded-full bg-white/10 px-4 py-1 text-sm font-medium uppercase tracking-widest border border-white/20 backdrop-blur-sm" style={{ color: 'inherit' }}>{signo2}</span>
          </div>
          <p className="max-w-xl font-serif text-xl italic leading-relaxed opacity-90 drop-shadow-sm" style={{ color: 'inherit' }}>
            "{text}"
          </p>
        </div>
        <style>{`
          @keyframes twinkle {
            0% { opacity: 0.1; transform: scale(0.8); }
            100% { opacity: 1; transform: scale(1.2); }
          }
        `}</style>
      </div>
    </section>
  );
});

const RadarDestino = memo(({ location, media, mediaType, trigger }: { location: string, media: string, mediaType: "image" | "video", trigger?: string }) => {
  const [revealed, setRevealed] = useState(false);

  return (
    <section className="mx-auto max-w-md px-6 py-12 text-center">
      <h3 className="mb-8 font-serif text-3xl font-bold drop-shadow-sm" style={{ color: 'inherit' }}>
        {trigger === "Amizade" ? "Onde a Amizade Começou" : "Onde Tudo Começou"}
      </h3>
      
      {!revealed ? (
        <div 
          onClick={() => setRevealed(true)} 
          className="relative mx-auto flex h-64 w-64 cursor-pointer items-center justify-center overflow-hidden rounded-full border-4 border-white/30 bg-black/40 shadow-2xl backdrop-blur-md"
        >
          {/* Grid lines */}
          <div className="absolute inset-0 rounded-full border border-white/20 m-8"></div>
          <div className="absolute inset-0 rounded-full border border-white/20 m-16"></div>
          <div className="absolute h-full w-[1px] bg-white/20"></div>
          <div className="absolute w-full h-[1px] bg-white/20"></div>
          
          {/* Sweeping radar */}
          <div className="absolute inset-0 origin-center animate-[spin_3s_linear_infinite] rounded-full bg-[conic-gradient(from_0deg,transparent_0_280deg,rgba(255,255,255,0.3)_360deg)]"></div>
          
          {/* Blips */}
          <div className="absolute top-1/4 left-1/3 h-2 w-2 rounded-full bg-white animate-ping"></div>
          <div className="absolute bottom-1/3 right-1/4 h-3 w-3 rounded-full bg-white animate-ping" style={{ animationDelay: '1s' }}></div>
          
          <MapPin className="relative z-10 h-10 w-10 text-white drop-shadow-lg" />
          <p className="absolute bottom-6 z-10 text-xs font-bold uppercase tracking-widest text-white/80">Toque para rastrear</p>
        </div>
      ) : (
        <motion.div 
          initial={{ scale: 0.8, opacity: 0, rotate: -5 }} 
          animate={{ scale: 1, opacity: 1, rotate: 0 }} 
          className="overflow-hidden rounded-3xl bg-white/10 p-4 shadow-2xl border border-white/20 backdrop-blur-md"
        >
          <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-black/20 border border-white/10">
            {media ? (
              mediaType === "video" ? (
                <video src={media} autoPlay loop muted playsInline className="h-full w-full object-cover" />
              ) : (
                <img src={media} alt="Onde tudo começou" className="h-full w-full object-cover" />
              )
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-white/5 text-white/50">
                <MapPin className="h-16 w-16" />
              </div>
            )}
          </div>
          <div className="mt-6 mb-2">
            <h4 className="font-serif text-2xl font-bold drop-shadow-sm" style={{ color: 'inherit' }}>{location || "Nosso lugar especial"}</h4>
            <p className="mt-2 text-sm font-medium uppercase tracking-widest opacity-80" style={{ color: 'inherit' }}>O ponto exato da colisão</p>
          </div>
        </motion.div>
      )}
    </section>
  );
});

const PoteDeMotivos = memo(({ motivos, trigger }: { motivos: string[], trigger?: string }) => {
  const [revealedIndex, setRevealedIndex] = useState(-1);
  const [isExtracting, setIsExtracting] = useState(false);

  const extractReason = () => {
    if (isExtracting || revealedIndex >= motivos.length - 1) return;
    setIsExtracting(true);
    setTimeout(() => {
      setRevealedIndex(prev => prev + 1);
      setIsExtracting(false);
    }, 800);
  };

  return (
    <section className="mx-auto max-w-md px-6 py-12 text-center">
      <h3 className="mb-8 font-serif text-3xl font-bold drop-shadow-sm" style={{ color: 'inherit' }}>
        {trigger === "Amizade" ? "Pote de Memórias" : "Por que eu te amo?"}
      </h3>
      <div className="relative flex flex-col items-center">
        {/* The Jar */}
        <div 
          onClick={extractReason}
          className={`relative h-64 w-48 cursor-pointer transition-transform hover:scale-105 active:scale-95 ${revealedIndex >= motivos.length - 1 ? 'opacity-50 grayscale' : ''}`}
        >
          {/* Jar Body */}
          <div className="absolute inset-0 rounded-b-[3rem] rounded-t-xl border-4 border-white/40 bg-white/10 backdrop-blur-sm shadow-2xl">
            {/* Jar Neck */}
            <div className="absolute -top-4 left-1/2 h-6 w-24 -translate-x-1/2 rounded-md border-4 border-white/40 bg-white/10"></div>
            {/* Jar Content (Papers) */}
            <div className="absolute inset-4 flex flex-wrap justify-center gap-1 overflow-hidden opacity-40">
              {motivos.map((_, i) => (
                <motion.div 
                  key={i}
                  animate={{ 
                    y: i <= revealedIndex ? -200 : 0,
                    opacity: i <= revealedIndex ? 0 : 1
                  }}
                  className="h-6 w-10 rounded-sm bg-white/80 shadow-sm"
                  style={{ rotate: `${Math.random() * 360}deg` }}
                />
              ))}
            </div>
          </div>
          {/* Label */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-lg bg-white/20 px-4 py-2 border border-white/30 backdrop-blur-md">
            <span className="font-serif text-xs font-bold uppercase tracking-widest text-white">Motivos para te amar</span>
          </div>
        </div>

        {/* Floating Paper Animation */}
        <AnimatePresence>
          {isExtracting && (
            <motion.div
              initial={{ y: 0, scale: 0.5, opacity: 0, rotate: 0 }}
              animate={{ y: -150, scale: 1.2, opacity: 1, rotate: 15 }}
              exit={{ y: -200, scale: 0.8, opacity: 0 }}
              className="absolute top-20 z-20 h-12 w-20 rounded-sm bg-white shadow-2xl"
            />
          )}
        </AnimatePresence>

        {/* Revealed Reason */}
        <AnimatePresence mode="wait">
          {revealedIndex >= 0 && !isExtracting && (
            <motion.div
              key={revealedIndex}
              initial={{ y: 20, opacity: 0, scale: 0.9 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              className="mt-12 rounded-3xl bg-white/10 p-8 shadow-2xl border border-white/20 backdrop-blur-md w-full"
            >
              <p className="font-serif text-xl italic leading-relaxed text-white">
                "{motivos[revealedIndex]}"
              </p>
              <div className="mt-4 text-xs font-bold uppercase tracking-widest opacity-60 text-white">
                {revealedIndex + 1} de {motivos.length} motivos
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {revealedIndex < motivos.length - 1 && !isExtracting && (
          <p className="mt-6 text-sm font-medium uppercase tracking-widest opacity-70 animate-pulse">
            {trigger === "Amizade" ? "Toque no pote para retirar uma memória" : "Toque no pote para retirar um motivo"}
          </p>
        )}
      </div>
    </section>
  );
});

const Raspadinha = memo(({ trigger, templates }: { trigger?: string, templates?: any[] }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [prize, setPrize] = useState("");
  
  const defaultPrizes = [
    "Vale 1 Desejo Livre", 
    "Café na Cama", 
    "Massagem de 30 min", 
    "Vale um Beijo Apaixonado", 
    "Você escolhe o filme hoje", 
    "Vale um jantar feito por mim"
  ];

  const friendshipPrizes = [
    "Vale uma Pizza", 
    "Vale um Cinema", 
    "Vale um Rolê", 
    "Vale um Game", 
    "Vale um Abraço", 
    "Vale uma Cerveja/Refri"
  ];

  const motherPrizes = [
    "Vale um Almoço Especial", 
    "Dia de Rainha", 
    "Vale um Abraço Gigante", 
    "Vale uma Faxina Completa", 
    "Vale um Passeio Juntos", 
    "Vale um Presente Surpresa"
  ];

  useEffect(() => {
    const template = templates?.find(t => t.category === trigger);
    const prizes = template?.prizes || (trigger === "Amizade" ? friendshipPrizes : trigger === "Mãe" ? motherPrizes : defaultPrizes);
    setPrize(prizes[Math.floor(Math.random() * prizes.length)]);
  }, [trigger, templates]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || isRevealed) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, '#94a3b8');
    gradient.addColorStop(0.5, '#cbd5e1');
    gradient.addColorStop(1, '#94a3b8');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.font = 'bold 24px sans-serif';
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RASPE AQUI', canvas.width / 2, canvas.height / 2);

    let isDrawing = false;
    let scratchCount = 0;

    const getCoordinates = (e: MouseEvent | TouchEvent) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      
      let clientX, clientY;
      if ('touches' in e) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
      } else {
        clientX = e.clientX;
        clientY = e.clientY;
      }
      
      return {
        x: (clientX - rect.left) * scaleX,
        y: (clientY - rect.top) * scaleY
      };
    };

    const scratch = (e: MouseEvent | TouchEvent) => {
      if (!isDrawing) return;
      e.preventDefault();
      
      const { x, y } = getCoordinates(e);

      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(x, y, 25, 0, Math.PI * 2);
      ctx.fill();

      scratchCount++;
      if (scratchCount % 30 === 0) { // Increased threshold to reduce getImageData calls
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        let transparent = 0;
        for (let i = 3; i < imgData.data.length; i += 4) {
          if (imgData.data[i] < 128) transparent++;
        }
        if (transparent / (canvas.width * canvas.height) > 0.4) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          setIsRevealed(true);
          
          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#f43f5e', '#fbbf24', '#38bdf8']
          });
        }
      }
    };

    const start = (e: MouseEvent | TouchEvent) => {
      isDrawing = true;
      scratch(e);
    };
    const end = () => { isDrawing = false; };

    canvas.addEventListener('mousedown', start);
    canvas.addEventListener('touchstart', start, { passive: false });
    canvas.addEventListener('mousemove', scratch, { passive: false });
    canvas.addEventListener('touchmove', scratch, { passive: false });
    canvas.addEventListener('mouseup', end);
    canvas.addEventListener('touchend', end);
    canvas.addEventListener('mouseleave', end);

    return () => {
      canvas.removeEventListener('mousedown', start);
      canvas.removeEventListener('touchstart', start);
      canvas.removeEventListener('mousemove', scratch);
      canvas.removeEventListener('touchmove', scratch);
      canvas.removeEventListener('mouseup', end);
      canvas.removeEventListener('touchend', end);
      canvas.removeEventListener('mouseleave', end);
    }
  }, [isRevealed]);

  return (
    <section className="mx-auto max-w-md px-6 py-12 text-center">
      <div className="rounded-[2.5rem] bg-white/10 p-8 shadow-2xl border border-white/20 backdrop-blur-md">
        <div className="mb-6 flex justify-center">
          <div className="rounded-full bg-white/20 p-4 border border-white/30" style={{ color: "inherit" }}>
            <Ticket className="h-8 w-8" />
          </div>
        </div>
        <h3 className="mb-2 font-serif text-3xl font-bold drop-shadow-sm" style={{ color: "inherit" }}>
          {trigger === "Amizade" ? "Raspadinha da Amizade" : trigger === "Mãe" ? "Mimo para Mamãe" : "Raspadinha do Amor"}
        </h3>
        <p className="mb-8 opacity-80" style={{ color: "inherit" }}>
          {trigger === "Amizade" ? "Passe o dedo para revelar seu vale-amizade." : trigger === "Mãe" ? "Passe o dedo para revelar seu presente." : "Passe o dedo para revelar seu prêmio especial."}
        </p>
        
        <div className="relative mx-auto h-40 w-full max-w-[280px] overflow-hidden rounded-2xl bg-white/5 border border-white/10 shadow-inner flex items-center justify-center select-none">
          <div className="px-4 text-center">
            <p className="text-xs font-bold uppercase tracking-widest mb-1 opacity-70" style={{ color: "inherit" }}>Você ganhou</p>
            <p className="text-xl font-bold leading-tight drop-shadow-sm" style={{ color: "inherit" }}>{prize}</p>
          </div>
          
          {!isRevealed && (
            <canvas
              ref={canvasRef}
              width={280}
              height={160}
              className="absolute inset-0 h-full w-full cursor-pointer touch-none"
              style={{ touchAction: 'none' }}
            />
          )}
        </div>
      </div>
    </section>
  );
});

const PedidoReveal = memo(({ type, pedidoType }: { type: string, pedidoType: "Namoro" | "Casamento" }) => {
  const [revealed, setRevealed] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isPressing, setIsPressing] = useState(false);
  const [isBoxOpen, setIsBoxOpen] = useState(false);
  const question = pedidoType === "Casamento" ? "Quer casar comigo?" : "Quer namorar comigo?";

  useEffect(() => {
    let interval: any;
    if (isPressing && progress < 100) {
      interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setRevealed(true);
            return 100;
          }
          return prev + 2;
        });
      }, 30);
    } else if (!isPressing && progress < 100) {
      setProgress(0);
    }
    return () => clearInterval(interval);
  }, [isPressing, progress]);

  const renderContent = () => {
    if (revealed) {
      return (
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", bounce: 0.5 }}
          className="text-center"
        >
          <h2 className="font-serif text-4xl sm:text-6xl md:text-7xl font-bold drop-shadow-lg mb-4" style={{ color: "inherit" }}>
            {question}
          </h2>
          <p className="font-medium uppercase tracking-widest text-sm opacity-80" style={{ color: "inherit" }}>A resposta é com você...</p>
        </motion.div>
      );
    }

    switch (type) {
      case "simples":
        return (
          <motion.button
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ repeat: Infinity, duration: 2 }}
            onClick={() => setRevealed(true)}
            className="flex flex-col items-center gap-4 transition-colors opacity-90 hover:opacity-100"
            style={{ color: "inherit" }}
          >
            <Heart className="h-20 w-20 fill-current drop-shadow-lg" />
            <span className="font-bold uppercase tracking-widest text-sm">Toque no coração</span>
          </motion.button>
        );
      case "sincronia":
        return (
          <div className="flex flex-col items-center gap-8">
            <div className="relative h-40 w-40 flex items-center justify-center">
              <svg className="absolute inset-0 h-full w-full -rotate-90">
                <circle
                  cx="80"
                  cy="80"
                  r="70"
                  stroke="currentColor"
                  strokeWidth="8"
                  fill="transparent"
                  className="opacity-20"
                />
                <circle
                  cx="80"
                  cy="80"
                  r="70"
                  stroke="currentColor"
                  strokeWidth="8"
                  fill="transparent"
                  strokeDasharray={440}
                  strokeDashoffset={440 - (440 * progress) / 100}
                  className="transition-all duration-100"
                />
              </svg>
              <motion.button
                onMouseDown={() => setIsPressing(true)}
                onMouseUp={() => setIsPressing(false)}
                onMouseLeave={() => setIsPressing(false)}
                onTouchStart={() => setIsPressing(true)}
                onTouchEnd={() => setIsPressing(false)}
                animate={{ scale: isPressing ? 0.9 : 1 }}
                className="relative z-10 flex h-28 w-28 items-center justify-center rounded-full bg-white/10 backdrop-blur-md border border-white/30 shadow-xl"
              >
                <Heart className={`h-12 w-12 ${isPressing ? 'fill-current animate-pulse' : ''}`} />
              </motion.button>
            </div>
            <div className="text-center">
              <p className="font-bold uppercase tracking-widest text-sm mb-2">Sincronia de Corações</p>
              <p className="text-xs opacity-70">Mantenha pressionado para sincronizar</p>
            </div>
          </div>
        );
      case "divertido":
        return (
          <div className="flex flex-col items-center gap-6">
            <span className="font-bold uppercase tracking-widest text-sm opacity-80" style={{ color: "inherit" }}>Escolha um baú da sorte</span>
            <div className="flex gap-4 sm:gap-8">
              {[1, 2, 3].map((i) => (
                <motion.button
                  key={i}
                  whileHover={{ scale: 1.1, rotate: [-5, 5, -5, 0] }}
                  onClick={() => setRevealed(true)}
                  className="rounded-2xl bg-white/10 p-6 shadow-xl border border-white/20 transition-all hover:bg-white/20"
                  style={{ color: "inherit" }}
                >
                  <Gift className="h-10 w-10 sm:h-12 sm:w-12" />
                </motion.button>
              ))}
            </div>
          </div>
        );
      case "caixinha_veludo":
        return (
          <div className="flex flex-col items-center gap-8">
            <motion.div
              drag="y"
              dragConstraints={{ top: -200, bottom: 0 }}
              dragElastic={0.2}
              onDragEnd={(_, info) => {
                if (info.offset.y < -100) {
                  setIsBoxOpen(true);
                  setTimeout(() => setRevealed(true), 1000);
                }
              }}
              className="relative cursor-grab active:cursor-grabbing"
            >
              <div className="relative h-48 w-48 flex items-center justify-center">
                {/* Bottom of the box */}
                <div className="absolute bottom-0 h-24 w-40 bg-rose-900 rounded-b-lg shadow-2xl border-t-2 border-rose-800"></div>
                
                {/* Ring inside (revealed when lid is up) */}
                <motion.div 
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: isBoxOpen ? -10 : 20, opacity: isBoxOpen ? 1 : 0 }}
                  className="absolute z-10"
                >
                  <div className="h-12 w-12 rounded-full border-4 border-amber-400 flex items-center justify-center shadow-[0_0_20px_rgba(251,191,36,0.6)]">
                    <div className="h-4 w-4 bg-white rotate-45 shadow-[0_0_10px_white]"></div>
                  </div>
                </motion.div>

                {/* Lid of the box */}
                <motion.div 
                  animate={{ y: isBoxOpen ? -100 : 0, rotateX: isBoxOpen ? -45 : 0 }}
                  className="absolute bottom-24 h-24 w-40 bg-rose-900 rounded-t-lg border-b-2 border-rose-950 shadow-lg z-20 origin-bottom"
                >
                  <div className="absolute top-4 left-1/2 -translate-x-1/2 h-1 w-8 bg-amber-400/30 rounded-full"></div>
                </motion.div>
              </div>
            </motion.div>
            <div className="text-center">
              <p className="font-bold uppercase tracking-widest text-sm mb-2">A Caixinha de Veludo</p>
              <p className="text-xs opacity-70">Deslize para cima para abrir</p>
            </div>
          </div>
        );
      case "magico":
        return (
          <motion.button
            whileHover={{ scale: 1.05 }}
            onClick={() => setRevealed(true)}
            className="relative overflow-hidden flex h-32 w-full max-w-xs items-center justify-center rounded-3xl bg-white/10 shadow-2xl border border-white/20 backdrop-blur-md"
          >
            <Star className="h-10 w-10 animate-pulse relative z-10" style={{ color: "inherit" }} />
            <span className="ml-4 font-serif text-xl italic relative z-10" style={{ color: "inherit" }}>Faça um pedido...</span>
          </motion.button>
        );
      case "misterioso":
        return (
          <div className="flex flex-col items-center gap-6">
            <div className="relative overflow-hidden rounded-2xl bg-white/5 p-8 blur-sm transition-all duration-1000 select-none border border-white/10">
              <h2 className="font-serif text-4xl sm:text-5xl font-bold opacity-50" style={{ color: "inherit" }}>
                {question}
              </h2>
            </div>
            <button
              onClick={() => setRevealed(true)}
              className="flex items-center gap-2 rounded-full bg-white/20 px-6 py-3 text-sm font-bold shadow-lg hover:bg-white/30 transition-colors backdrop-blur-md border border-white/20"
              style={{ color: "inherit" }}
            >
              <Eye className="h-4 w-4" />
              Revelar Mensagem Secreta
            </button>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <section className="mx-auto max-w-3xl px-4 sm:px-6 py-20 flex justify-center min-h-[40vh] items-center">
      <AnimatePresence mode="wait">
        <motion.div key={revealed ? "revealed" : "hidden"} className="w-full flex justify-center">
          {renderContent()}
        </motion.div>
      </AnimatePresence>
    </section>
  );
});

const FloatingFlowers = () => {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {[...Array(15)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute text-rose-300/30"
          initial={{
            y: "110vh",
            x: `${Math.random() * 100}vw`,
            scale: Math.random() * 0.5 + 0.5,
            opacity: Math.random() * 0.4 + 0.1,
          }}
          animate={{
            y: "-10vh",
            x: `${Math.random() * 100}vw`,
            rotate: Math.random() * 360,
          }}
          transition={{
            duration: Math.random() * 12 + 18,
            repeat: Infinity,
            ease: "linear",
            delay: Math.random() * 12,
          }}
        >
          <Flower fill="currentColor" className="h-6 w-6 sm:h-10 sm:w-10" />
        </motion.div>
      ))}
    </div>
  );
};

const FloatingStars = () => {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {[...Array(20)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute text-amber-400/20"
          initial={{
            y: "110vh",
            x: `${Math.random() * 100}vw`,
            scale: Math.random() * 0.3 + 0.3,
            opacity: Math.random() * 0.4 + 0.1,
          }}
          animate={{
            y: "-10vh",
            x: `${Math.random() * 100}vw`,
            rotate: Math.random() * 360,
          }}
          transition={{
            duration: Math.random() * 15 + 20,
            repeat: Infinity,
            ease: "linear",
            delay: Math.random() * 15,
          }}
        >
          <Star fill="currentColor" className="h-4 w-4 sm:h-6 sm:w-6" />
        </motion.div>
      ))}
    </div>
  );
};

const FloatingHearts = () => {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {[...Array(15)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute text-white/20"
          initial={{
            y: "110vh",
            x: `${Math.random() * 100}vw`,
            scale: Math.random() * 0.5 + 0.5,
            opacity: Math.random() * 0.3 + 0.1,
          }}
          animate={{
            y: "-10vh",
            x: `${Math.random() * 100}vw`,
            rotate: Math.random() * 360,
          }}
          transition={{
            duration: Math.random() * 10 + 15,
            repeat: Infinity,
            ease: "linear",
            delay: Math.random() * 10,
          }}
        >
          <Heart fill="currentColor" className="h-8 w-8 sm:h-12 sm:w-12" />
        </motion.div>
      ))}
    </div>
  );
};

export default function App() {
  const [step, setStep] = useState<"form" | "preview">("form");
  const [isOpened, setIsOpened] = useState(false);
  const [loading, setLoading] = useState(false);
  const [trigger, setTrigger] = useState<TriggerType>("Romance");
  const [pedidoType, setPedidoType] = useState<"Namoro" | "Casamento">("Namoro");
  const [pedidoReveal, setPedidoReveal] = useState<"simples" | "divertido" | "caixinha_veludo" | "magico" | "misterioso" | "sincronia">("simples");
  const [objective, setObjective] = useState("Aniversário de namoro");
  const [affinityLevel, setAffinityLevel] = useState<"Colega" | "Amigo" | "Melhor Amigo" | "Quase Irmão/Irmã">("Amigo");
  const [friendshipTone, setFriendshipTone] = useState<"Homem para Homem" | "Mulher para Mulher" | "Misto">("Misto");
  const [name1, setName1] = useState("");
  const [name2, setName2] = useState("");
  const [story, setStory] = useState("");
  const [startDate, setStartDate] = useState(""); // Replaced dynamicField with startDate
  
  // New features state
  const [createConstellation, setCreateConstellation] = useState(false);
  const [signo1, setSigno1] = useState(zodiacSigns[0]);
  const [signo2, setSigno2] = useState(zodiacSigns[0]);
  const [enableRoulette, setEnableRoulette] = useState(true);
  const [enableScratchOff, setEnableScratchOff] = useState(true);
  const [enableRadar, setEnableRadar] = useState(false);
  const [enableSoneto, setEnableSoneto] = useState(true);
  const [enableMotivos, setEnableMotivos] = useState(true);
  const [motivos, setMotivos] = useState<string[]>([""]);
  const [radarLocation, setRadarLocation] = useState("");
  const [radarMedia, setRadarMedia] = useState("");
  const [radarMediaType, setRadarMediaType] = useState<"image" | "video">("image");

  const [internalSongs, setInternalSongs] = useState<{title: string, url: string}[]>([]);
  const [tokenUsage, setTokenUsage] = useState<{ prompt: number, candidates: number, total: number, costUsd: number, costBrl: number } | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [isExternalView, setIsExternalView] = useState(() => {
    return typeof window !== "undefined" && new URLSearchParams(window.location.search).has("id");
  });
  const [isCapsulePaid, setIsCapsulePaid] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const isDemoModeRef = useRef(false);
  useEffect(() => { isDemoModeRef.current = isDemoMode; }, [isDemoMode]);
  const [view, setView] = useState<"form" | "preview" | "admin" | "dashboard">("form");
  const [returnView, setReturnView] = useState<"form" | "admin" | "dashboard">("form");
  const [showCheckout, setShowCheckout] = useState(false);
  const [pendingCapsuleId, setPendingCapsuleId] = useState<string | null>(null);
  const [userCapsules, setUserCapsules] = useState<any[]>([]);
  const [allCapsules, setAllCapsules] = useState<any[]>([]);
  const [globalMusic, setGlobalMusic] = useState<any[]>([]);
  const [experienceTemplates, setExperienceTemplates] = useState<any[]>([]);
  const [isAdminView, setIsAdminView] = useState(false);
  const [adminTab, setAdminTab] = useState<"capsules" | "music" | "users" | "experiences">("capsules");
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [confirmModal, setConfirmModal] = useState<{
    show: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({ show: false, title: '', message: '', onConfirm: () => {} });

  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' | 'info' }>({ show: false, message: '', type: 'info' });
  const [showNewTemplateModal, setShowNewTemplateModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showGenerationChoice, setShowGenerationChoice] = useState(false);
  const [showDemoNag, setShowDemoNag] = useState(false);
  const [selectedPlanInfo, setSelectedPlanInfo] = useState<{id: string, price: number, title: string} | null>(null);
  const [newTemplateData, setNewTemplateData] = useState({ category: '', options: '', prizes: '' });

  // IndexedDB Utilities to persist files across payment redirect
  const saveDraftLocally = async (id: string, data: any) => {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open("JessyDrafts", 1);
      request.onupgradeneeded = (e: any) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains("drafts")) {
          db.createObjectStore("drafts", { keyPath: "id" });
        }
      };
      request.onsuccess = (e: any) => {
        const db = e.target.result;
        const tx = db.transaction("drafts", "readwrite");
        const store = tx.objectStore("drafts");
        store.put({ id, ...data, timestamp: Date.now() });
        tx.oncomplete = () => resolve(true);
      };
      request.onerror = (e) => reject(e);
    });
  };

  const getDraftLocally = async (id: string): Promise<any> => {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open("JessyDrafts", 1);
      request.onsuccess = (e: any) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains("drafts")) return resolve(null);
        const tx = db.transaction("drafts", "readonly");
        const store = tx.objectStore("drafts");
        const getReq = store.get(id);
        getReq.onsuccess = () => resolve(getReq.result);
      };
      request.onerror = (e) => reject(e);
    });
  };

  const deleteDraftLocally = async (id: string) => {
    const request = indexedDB.open("JessyDrafts", 1);
    request.onsuccess = (e: any) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains("drafts")) return;
      db.transaction("drafts", "readwrite").objectStore("drafts").delete(id);
    };
  };

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
  };

  const adminUsers = useMemo(() => {
    const usersMap: Record<string, { email: string, capsules: number, totalCost: number, lastActive: any }> = {};
    
    allCapsules.forEach(c => {
      const email = c.creatorEmail || "Anônimo";
      if (!usersMap[email]) {
        usersMap[email] = { email, capsules: 0, totalCost: 0, lastActive: c.createdAt };
      }
      usersMap[email].capsules += 1;
      usersMap[email].totalCost += (c.tokenUsage?.costBrl || 0);
      if (c.createdAt?.seconds > (usersMap[email].lastActive?.seconds || 0)) {
        usersMap[email].lastActive = c.createdAt;
      }
    });
    
    return Object.values(usersMap).sort((a, b) => b.totalCost - a.totalCost);
  }, [allCapsules]);

  const ADMIN_EMAIL = "EZEQUIELF566@gmail.com";

  // Auth Listener
  useEffect(() => {
    const checkServer = async () => {
      try {
        const response = await fetch("/api/health");
        const data = await response.json();
        console.log("Backend server health check:", data);
      } catch (error) {
        console.error("Backend server health check failed. The custom server might not be running.", error);
      }
    };
    checkServer();
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setIsAuthReady(true);
      if (u?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
        setIsAdminView(true);
      } else {
        setIsAdminView(false);
      }
    });
    
    // Show login prompt on mount if not logged in
    const timer = setTimeout(() => {
      if (!auth.currentUser && !isExternalView) {
        setShowLoginPrompt(true);
      }
    }, 2000);

    return () => {
      unsubscribe();
      clearTimeout(timer);
    };
  }, []);

  const handleInteraction = () => {
    if (!user && !hasInteracted && !isExternalView) {
      setHasInteracted(true);
      setShowLoginPrompt(true);
    }
  };

  // Mercado Pago Payment Handler
  const handleCheckout = async (planId: string, price: number, title: string) => {
    if (!user) {
      showToast("Por favor, faça login para continuar.", "info");
      setShowLoginPrompt(true);
      return;
    }

    // NEW Logic: If no demo was generated yet, ask the user to see it first
    if (!capsuleData) {
      setSelectedPlanInfo({ id: planId, price: price, title: title });
      setShowDemoNag(true);
      return;
    }

    setLoading(true);
    try {
      let currentCapsuleId = pendingCapsuleId;
      
      // If no capsule ID yet, create a "Draft" first without calling AI
      if (!currentCapsuleId) {
        currentCapsuleId = await generateCapsule('final');
        if (!currentCapsuleId) return;
      }

      const response = await fetch("/api/create-preference", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          capsuleId: currentCapsuleId,
          planId: planId,
          title: `Jessy - Plano ${title}`,
          price: price,
          userEmail: user.email
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Erro ao iniciar pagamento");
      }

      const { url } = await response.json();
      window.location.href = url;
    } catch (error: any) {
      console.error("Payment Error:", error);
      showToast(error.message || "Erro ao processar pagamento.", "error");
    } finally {
      setLoading(false);
    }
  };

  // Check for successful payment in URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paymentStatus = params.get("payment");
    const capsuleId = params.get("id");

    if (paymentStatus === "success" && capsuleId) {
      const planId = params.get("plan");
      const activateCapsule = async () => {
        try {
          setLoading(true);
          
          // TRY to find local draft first
          const localDraft = await getDraftLocally(capsuleId);
          
          // Try to get from firestore just in case (e.g. they refreshed before activation was complete)
          const docRef = doc(db, "capsules", capsuleId);
          const snap = await getDoc(docRef);
          
          if (snap.exists() && snap.data().isPaid) {
            window.history.replaceState({}, '', window.location.pathname);
            setLoading(false);
            return;
          }

          let expiresAt = null;
          if (planId === 'test') {
            expiresAt = new Date();
            expiresAt.setHours(expiresAt.getHours() + 24);
          } else if (planId === 'weekly') {
            expiresAt = new Date();
            expiresAt.setDate(expiresAt.getDate() + 7);
          } else if (planId === 'monthly') {
            expiresAt = new Date();
            expiresAt.setDate(expiresAt.getDate() + 30);
          } else if (planId === 'lifetime') {
            expiresAt = null;
          }

          if (localDraft) {
            showToast("Recebemos seu pagamento! Ativando sua cápsula...", "info");
            // Real upload happens ONLY NOW
            await triggerFinalActivation(capsuleId, planId, expiresAt, localDraft);
            await deleteDraftLocally(capsuleId);
          } else if (snap.exists()) {
            // Handle cases where draft was already on server or recovery
            const data = snap.data();
            if (!data.data) {
              await triggerFinalActivation(capsuleId, planId, expiresAt);
            } else {
              await setDoc(docRef, { 
                isPaid: true,
                plan: planId,
                paidAt: serverTimestamp(),
                expiresAt: expiresAt ? expiresAt : null
              }, { merge: true });
              showToast("Pagamento confirmado! Sua cápsula está ativa.", "success");
              confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
            }
          }
          
          setPendingCapsuleId(capsuleId);
          window.history.replaceState({}, '', window.location.pathname);
          fetchUserCapsules();
        } catch (e) {
          console.error("Error activating capsule:", e);
          showToast("Erro ao ativar cápsula. Contate o suporte.", "error");
        } finally {
          setLoading(false);
        }
      };
      activateCapsule();
    }
  }, [user]);

  const triggerFinalActivation = async (id: string, plan: string | null, exp: Date | null, localDraft: any = null) => {
    try {
      setLoading(true);
      const docRef = doc(db, "capsules", id);
      
      let finalData = localDraft;
      if (!finalData) {
        const snap = await getDoc(docRef);
        if (!snap.exists()) throw new Error("Cápsula não encontrada.");
        finalData = snap.data();
      }

      // 1. PERFORM REAL UPLOAD ONLY NOW (POST-PAYMENT)
      // Only if not already uploaded or if we have fresh local data
      let uploadedPhotoUrls: any[] = finalData.photos;
      let totalUsage = finalData.storageUsage || 0;
      let musicUrl = finalData.musicUrl;

      if (localDraft) {
        showToast("Processando suas mídias...", "info");
        // These are local blobs, need real server upload
        const result = await generateCapsule('activate_upload', { ...localDraft, id });
        // After activate_upload, the generateCapsule will return the new state or we can extract it
        // Re-run activation with uploaded data
        return; 
      }

      // Case for Direct generation activation
      await generateCapsule('activate', { ...finalData, id }); 
      
      // Update paid status after activation
      await setDoc(docRef, { 
        isPaid: true,
        plan: plan,
        paidAt: serverTimestamp(),
        expiresAt: exp ? exp : null
      }, { merge: true });

      showToast("Sua cápsula exclusiva foi criada e ativada!", "success");
      confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
    } catch (e) {
      console.error(e);
      showToast("Erro na geração final. Tente novamente.", "error");
    } finally {
      setLoading(false);
    }
  };

  const fetchUserCapsules = async () => {
    if (!user) return;
    try {
      const q = query(
        collection(db, "capsules"),
        where("creatorUid", "==", user.uid),
        orderBy("createdAt", "desc")
      );
      const querySnapshot = await getDocs(q);
      const capsules = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setUserCapsules(capsules);
    } catch (error) {
      console.error("Error fetching user capsules:", error);
    }
  };

  // Load All Capsules (Admin)
  const fetchAllCapsules = async () => {
    if (!isAdminView) return;
    try {
      const q = query(collection(db, "capsules"), orderBy("createdAt", "desc"), limit(100));
      const querySnapshot = await getDocs(q);
      const capsules = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setAllCapsules(capsules);
    } catch (error) {
      console.error("Error fetching all capsules:", error);
    }
  };

  // Load Global Music
  const fetchGlobalMusic = async () => {
    try {
      const q = query(collection(db, "global_music"), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);
      const dbMusic = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      const defaults = [
        { id: "def-1", title: "Jessy Love Story", artist: "Jessy AI", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
        { id: "def-2", title: "Sweet Memories", artist: "Jessy AI", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
        { id: "def-3", title: "Infinite Bond", artist: "Jessy AI", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" }
      ];
      
      // Always show defaults + what's in DB (avoid duplicates by URL)
      const existingUrls = new Set(dbMusic.map(m => (m as any).url));
      const uniqueDefaults = defaults.filter(d => !existingUrls.has(d.url));
      
      setGlobalMusic([...dbMusic, ...uniqueDefaults]);

      // If DB is empty and user is admin, try to bootstrap one real record for them
      if (dbMusic.length === 0 && auth.currentUser?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
         try {
           const id = Math.random().toString(36).substring(2, 10);
           await setDoc(doc(db, "global_music", id), {
             ...defaults[0],
             createdAt: serverTimestamp(),
             uploadedBy: "system"
           });
         } catch(e) {}
      }
    } catch (error) {
      console.error("Error fetching global music:", error);
    }
  };

  useEffect(() => {
    if (view === "dashboard") fetchUserCapsules();
    if (view === "admin") {
      fetchAllCapsules();
    }
    fetchGlobalMusic(); // Always fetch for the form/list
    
    const fetchExperienceTemplates = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, "experience_templates"));
        const templates = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setExperienceTemplates(templates);
        
        // Auto-bootstrap if empty and user is admin
        if (templates.length === 0 && user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() && view === "admin") {
          const defaults = [
            {
              category: "Romance",
              options: ["Ir ao Cinema", "Jantar Romântico", "Piquenique", "Noite de Jogos", "Viagem Surpresa", "Massagem", "Cozinhar Juntos", "Observar as Estrelas"],
              prizes: ["Vale 1 Desejo Livre", "Café na Cama", "Massagem de 30 min", "Vale um Beijo Apaixonado", "Você escolhe o filme hoje", "Vale um jantar feito por mim"]
            },
            {
              category: "Amizade",
              options: ["Ir ao Cinema", "Noite de Pizza", "Jogar Videogame", "Passeio no Parque", "Viagem de Bate-Volta", "Noite de Jogos de Tabuleiro", "Cozinhar Juntos", "Fazer uma Trilha", "Ir a um Show", "Dia de Praia/Piscina", "Maratona de Séries", "Ir a um Museu"],
              prizes: ["Vale uma Pizza", "Vale um Cinema", "Vale um Rolê", "Vale um Game", "Vale um Abraço", "Vale uma Cerveja/Refri"]
            },
            {
              category: "Mãe",
              options: ["Almoço em Família", "Dia de Spa", "Maratona de Filmes", "Cozinhar Juntos", "Passeio no Parque", "Café da Tarde Especial", "Viagem em Família", "Noite de Jogos", "Fazer um Piquenique", "Visitar um Lugar Especial", "Dia de Compras", "Workshop de Artesanato"],
              prizes: ["Vale um Almoço Especial", "Dia de Rainha", "Vale um Abraço Gigante", "Vale uma Faxina Completa", "Vale um Passeio Juntos", "Vale um Presente Surpresa"]
            }
          ];
          
          for (const d of defaults) {
            await setDoc(doc(db, "experience_templates", d.category.toLowerCase()), {
              ...d,
              updatedAt: serverTimestamp()
            });
          }
          // Instead of full reload, just update state or notify
          showToast("Modelos de experiência inicializados!", "success");
          const updatedSnap = await getDocs(collection(db, "experience_templates"));
          setExperienceTemplates(updatedSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        }
      } catch (error) {
        console.error("Failed to fetch experience templates:", error);
      }
    };
    fetchExperienceTemplates();
  }, [view, user, isAdminView]);

  // Load Capsule from URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const capsuleId = params.get("id");
    
    if (capsuleId) {
      const loadCapsule = async () => {
        setLoading(true);
        try {
          const docRef = doc(db, "capsules", capsuleId);
          const docSnap = await getDoc(docRef);
          
          if (docSnap.exists()) {
            const capsule = docSnap.data();
            
            if (capsule.expiresAt && new Date(capsule.expiresAt.seconds * 1000) < new Date()) {
              showToast("Este envelope expirou e foi removido.", "error");
              // Lazy deletion to save storage costs
              if (capsule.creatorUid) {
                deleteDoc(doc(db, "capsules", capsuleId)).catch(console.error);
              }
              window.history.replaceState({}, "", window.location.pathname);
              setIsExternalView(false);
              setStep("form");
              setLoading(false);
              return;
            }

            setCapsuleData(capsule.data);
            setIsCapsulePaid(capsule.isPaid || false);
            setPhotos(capsule.photos || []);
            setTrigger(capsule.trigger);
            setName1(capsule.name1 || "");
            setName2(capsule.name2 || "");
            setStartDate(capsule.startDate || "");
            setStep("preview");
            setIsOpened(false);
            setIsExternalView(true);

            // Load enabled experiences
            setEnableRoulette(capsule.enableRoulette || false);
            setEnableScratchOff(capsule.enableScratchOff || false);
            setEnableRadar(capsule.enableRadar || false);
            setEnableSoneto(capsule.enableSoneto || false);
            setEnableMotivos(capsule.enableMotivos || false);
            setCreateConstellation(capsule.createConstellation || false);
            setSigno1(capsule.signo1 || zodiacSigns[0]);
            setSigno2(capsule.signo2 || zodiacSigns[0]);
            setRadarLocation(capsule.radarLocation || "");
            setRadarMedia(capsule.radarMedia || "");
            setRadarMediaType(capsule.radarMediaType || "image");
            setPedidoReveal(capsule.pedidoReveal || "simples");
            setPedidoType(capsule.pedidoType || "Namoro");
            
            if (capsule.motivos) {
              setMotivos(capsule.motivos);
            }
            
            // Set music if exists
            if (capsule.musicUrl) {
              setSelectedSongs([{ title: "Música da Cápsula", artist: "Original", url: capsule.musicUrl }]);
            }

            setShareUrl(`${window.location.origin}${window.location.pathname}?id=${capsuleId}`);
            setPendingCapsuleId(capsuleId);
          } else {
            showToast("Cápsula não encontrada.", "error");
            window.history.replaceState({}, "", window.location.pathname);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `capsules/${capsuleId}`);
        } finally {
          setLoading(false);
        }
      };
      loadCapsule();
    }
  }, []);

  useEffect(() => {
    const fetchInternalMusic = async () => {
      try {
        const response = await fetch("/api/internal-music");
        const data = await response.json();
        setInternalSongs(data);
      } catch (error) {
        console.error("Failed to fetch internal music:", error);
      }
    };
    fetchInternalMusic();
  }, []);

  const handleViewCapsule = (c: any, rView: "admin" | "dashboard") => {
    setCapsuleData(c.data);
    setIsCapsulePaid(c.isPaid || false);
    setPhotos(c.photos || []);
    setTrigger(c.trigger);
    setName1(c.name1 || "");
    setName2(c.name2 || "");
    setStartDate(c.startDate || "");
    setEnableRoulette(c.enableRoulette || false);
    setEnableScratchOff(c.enableScratchOff || false);
    setEnableRadar(c.enableRadar || false);
    setEnableSoneto(c.enableSoneto || false);
    setEnableMotivos(c.enableMotivos || false);
    setCreateConstellation(c.createConstellation || false);
    setSigno1(c.signo1 || zodiacSigns[0]);
    setSigno2(c.signo2 || zodiacSigns[0]);
    setRadarLocation(c.radarLocation || "");
    setRadarMedia(c.radarMedia || "");
    setRadarMediaType(c.radarMediaType || "image");
    setPedidoReveal(c.pedidoReveal || "simples");
    setPedidoType(c.pedidoType || "Namoro");
    if (c.motivos) setMotivos(c.motivos);
    if (c.musicUrl) {
      setSelectedSongs([{ title: "Música da Cápsula", artist: "Original", url: c.musicUrl }]);
    } else {
      setSelectedSongs([]);
    }
    
    setStep("preview");
    setReturnView(rView);
    setView("preview");
    setIsOpened(false);
    setShareUrl(`${window.location.origin}${window.location.pathname}?id=${c.id}`);
  };

  const [spotifyLink, setSpotifyLink] = useState("");
  const [selectedSongs, setSelectedSongs] = useState<{title: string, artist: string, url: string, art?: string}[]>([]);
  const [currentSongIndex, setCurrentSongIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const isPlayingRef = useRef(isPlaying);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  const [photos, setPhotos] = useState<{url: string, type: "image" | "video"}[]>([]);
  const [capsuleData, setCapsuleData] = useState<CapsuleData | null>(null);
  const [currentStoryIndex, setCurrentStoryIndex] = useState(0);
  const [isCompressing, setIsCompressing] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const musicInputRef = useRef<HTMLInputElement>(null);
  const ffmpegRef = useRef(new FFmpeg());

  const selectedExperiencesCount = (createConstellation ? 1 : 0) + (photos.length > 0 ? 1 : 0) + (enableRoulette ? 1 : 0) + ((enableScratchOff && trigger !== "Pedido") ? 1 : 0) + ((enableRadar && trigger !== "Mãe") ? 1 : 0) + (enableSoneto ? 1 : 0) + (enableMotivos ? 1 : 0);
  const isFormValid = name1.trim() !== "" && name2.trim() !== "" && story.trim().length >= 20 && (startDate !== "" || (trigger === "Pedido" && pedidoType === "Namoro")) && selectedSongs.length >= 1 && selectedExperiencesCount >= 2;

  // Sync objective with trigger
  useEffect(() => {
    if (trigger === "Pedido") return;
    
    const friendshipOptions = ["Aniversário do(a) melhor amigo(a)", "Agradecimento por tudo", "Recordação de momentos", "Surpresa de amizade"];
    const romanticOptions = ["Aniversário de namoro", "Aniversário de casamento", "Dia dos namorados", "Valentine's Day"];
    const motherOptions = ["Dia das Mães", "Aniversário da Mãe", "Homenagem Especial", "Homenagem Especial (Esposa)", "Agradecimento"];
    
    if (trigger === "Mãe") {
      setCreateConstellation(false);
      if (!motherOptions.includes(objective)) {
        setObjective(motherOptions[0]);
      }
    } else if (trigger === "Amizade") {
      if (!friendshipOptions.includes(objective)) {
        setObjective(friendshipOptions[0]);
      }
    } else {
      if (!romanticOptions.includes(objective)) {
        setObjective(romanticOptions[0]);
      }
    }
  }, [trigger]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files).slice(0, 8 - photos.length);
      
      const imageFiles = filesArray.filter((f: File) => f.type.startsWith("image/"));
      const videoFiles = filesArray.filter((f: File) => f.type.startsWith("video/"));

      // Process Images
      if (imageFiles.length > 0) {
        setIsCompressing(true);
        const options = {
          maxSizeMB: 2, // Medium optimization
          maxWidthOrHeight: 1920,
          useWebWorker: true,
          initialQuality: 0.85,
        };

        try {
          const processedImages = await Promise.all(
            imageFiles.map(async (file: File) => {
              try {
                const compressedFile = await imageCompression(file, options);
                return { url: URL.createObjectURL(compressedFile), type: "image" as const };
              } catch (error) {
                return { url: URL.createObjectURL(file), type: "image" as const };
              }
            })
          );
          setPhotos(prev => [...prev, ...processedImages]);
        } finally {
          setIsCompressing(false);
        }
      }

      // Process Videos
      if (videoFiles.length > 0) {
        const rawVideos = videoFiles.map((file: File) => ({ url: URL.createObjectURL(file), type: "video" as const }));
        setPhotos(prev => [...prev, ...rawVideos]);
      }
    }
  };

  const handleMusicUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;

    const isCurrentlyAdmin = view === "admin";
    const rawFiles = Array.from(e.target.files);
    const filesArray = isCurrentlyAdmin ? rawFiles : rawFiles.slice(0, 5 - selectedSongs.length) as File[];
    
    if (filesArray.length === 0 && !isCurrentlyAdmin) {
      showToast("Você já atingiu o limite de 5 músicas.", "info");
      return;
    }

    try {
      console.log(`Iniciando upload de ${filesArray.length} arquivos. Admin: ${isCurrentlyAdmin}`);
      if (isCurrentlyAdmin) setLoading(true);
      
      const newSongs = await Promise.all(
        filesArray.map(async (file: File) => {
          console.log(`Processando arquivo: ${file.name} (${file.size} bytes)`);
          
          if (!file.type.startsWith('audio/')) {
            console.warn(`Arquivo ${file.name} não é um áudio válido.`);
          }
          
          const songTitle = file.name.replace(/\.[^/.]+$/, "");
          const songUrl = URL.createObjectURL(file);

          if (isCurrentlyAdmin) {
            try {
              console.log(`Enviando ${file.name} para o servidor local...`);
              
              const formData = new FormData();
              formData.append("file", file);

              const response = await fetch("/api/upload-media", {
                method: "POST",
                body: formData,
              });

              if (!response.ok) {
                const errorText = await response.text();
                console.error("Admin music upload failed:", errorText);
                throw new Error(`Erro no servidor: ${response.status} ${response.statusText}`);
              }

              const contentType = response.headers.get("content-type");
              if (!contentType || !contentType.includes("application/json")) {
                const text = await response.text();
                console.error("Non-JSON response received in admin:", text);
                throw new Error("O servidor retornou uma resposta inválida (não JSON).");
              }

              const result = await response.json();
              console.log(`Upload concluído para ${file.name}. URL: ${result.url}`);
              
              console.log(`Salvando metadados no Firestore para ${file.name}...`);
              const musicId = Math.random().toString(36).substring(2, 15);
              await setDoc(doc(db, "global_music", musicId), {
                id: musicId,
                title: songTitle,
                url: result.url, // URL local do servidor
                uploadedBy: user?.email,
                createdAt: serverTimestamp(),
                fileSize: result.size
              });
              console.log(`Documento criado com sucesso para ${file.name}`);
            } catch (uploadErr) {
              console.error(`Erro fatal no upload de ${file.name}:`, uploadErr);
              throw uploadErr;
            }
          }

          return {
            title: songTitle,
            artist: "Upload Local",
            url: songUrl
          };
        })
      );

      if (isCurrentlyAdmin) {
        console.log("Uploads concluídos. Atualizando biblioteca...");
        try {
          await fetchGlobalMusic();
        } catch (fetchErr) {
          console.error("Erro ao atualizar lista de músicas:", fetchErr);
        }
        showToast("Músicas enviadas com sucesso! 🎵", "success");
      } else {
        setSelectedSongs(prev => [...prev, ...newSongs]);
      }
      
      e.target.value = ""; 
    } catch (error: any) {
      console.error("Erro geral no handleMusicUpload:", error);
      
      // Detailed error check for the user
      const errorMsg = error?.message || "";
      if (errorMsg.includes("network-error") || errorMsg.includes("failed-preflight-check") || errorMsg.includes("CORS")) {
        showToast("⚠️ BLOQUEIO DETECTADO: Desative seu Ad-blocker para enviar arquivos.", "error");
      } else {
        showToast("Erro ao enviar música. Verifique sua conexão.", "error");
      }
    } finally {
      console.log("Finalizando processo de upload, resetando loading.");
      setLoading(false);
    }
  };

  const handleRadarMediaUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setRadarMediaType(file.type.startsWith("video/") ? "video" : "image");
      setRadarMedia(URL.createObjectURL(file));
    }
  };

  // Initialize audio object once
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.preload = "auto";
    }
    
    const handleEnded = () => {
      if (selectedSongs.length > 1) {
        setCurrentSongIndex((prev) => (prev + 1) % selectedSongs.length);
      } else {
        audioRef.current?.play().catch(e => console.error("Audio replay error:", e));
      }
    };

    audioRef.current.addEventListener('ended', handleEnded);
    return () => {
      audioRef.current?.removeEventListener('ended', handleEnded);
    };
  }, [selectedSongs.length]);

  // Update audio source when song changes
  useEffect(() => {
    const currentSong = selectedSongs[currentSongIndex];
    if (!currentSong || !audioRef.current) return;

    const absoluteUrl = currentSong.url.startsWith('blob:') 
      ? currentSong.url 
      : new URL(currentSong.url, window.location.origin).href;

    if (audioRef.current.src !== absoluteUrl) {
      const wasPlaying = isPlaying;
      audioRef.current.pause();
      
      // Safety check for empty or invalid URLs
      if (!absoluteUrl || absoluteUrl.endsWith('/') || absoluteUrl === window.location.origin + '/') {
        console.warn("Invalid audio URL ignored:", absoluteUrl);
        return;
      }

      audioRef.current.src = absoluteUrl;
      audioRef.current.load();
      
      if (wasPlaying) {
        audioRef.current.play().catch(e => {
          if (e.name !== 'AbortError') {
            console.error("Auto-play error after source change:", e);
          }
        });
      }
    }
  }, [selectedSongs, currentSongIndex]);

  // Handle play/pause state
  useEffect(() => {
    if (!audioRef.current) return;
    
    if (isPlaying) {
      const playPromise = audioRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(e => {
          // This might fail if not triggered by user, which is fine as togglePlay handles the click
          console.warn("Background play attempt failed (expected on mobile):", e);
        });
      }
    } else {
      audioRef.current.pause();
    }
  }, [isPlaying]);

  const togglePlay = () => {
    const newIsPlaying = !isPlaying;
    if (audioRef.current) {
      if (newIsPlaying) {
        // On mobile, the first play() must be direct
        const playPromise = audioRef.current.play();
        if (playPromise !== undefined) {
          playPromise.catch(e => {
            console.error("Manual play error:", e);
            // If it fails, try loading again
            audioRef.current?.load();
          });
        }
      } else {
        audioRef.current.pause();
      }
    }
    setIsPlaying(newIsPlaying);
  };

  const generateCapsule = async (mode: 'demo' | 'final' | 'activate' | 'activate_upload' = 'final', activationData: any = null) => {
    // Ensure mode is a string and not an event (from form submit)
    const activeMode = typeof mode === 'string' ? mode : 'final';
    
    if (!isFormValid && activeMode !== 'activate' && activeMode !== 'activate_upload') {
      showToast("Por favor, preencha todos os campos obrigatórios.", "error");
      return;
    }

    if (activeMode === 'final' && !user) {
      showToast("Você precisa estar logado para gerar a versão definitiva.", "info");
      setShowLoginPrompt(true);
      return;
    }
    
    setIsDemoMode(activeMode === 'demo');
    setLoading(true);

    try {
      const capsuleId = activationData?.id || Math.random().toString(36).substring(2, 15);
      
      // Handle Photos/Videos uploads (Shared logic)
      const uploadMedia = async (currentPhotos: any[], id: string) => {
        let totalSize = 0;
        const urls = await Promise.all(
          currentPhotos.map(async (photo, index) => {
            if (photo.url.startsWith("http") && !photo.url.startsWith("blob:")) return photo.url; 
            try {
              const response = await fetch(photo.url);
              const blob = await response.blob();
              totalSize += blob.size;
              const fileExt = photo.type === "video" ? "mp4" : "jpg";
              const fileName = `capsules/${id}/media_${index}_${Date.now()}.${fileExt}`;
              const storageRef = ref(storage, fileName);
              await uploadBytes(storageRef, blob);
              return await getDownloadURL(storageRef);
            } catch (err) {
              console.error(`Falha no upload da mídia ${index}:`, err);
              return photo.url;
            }
          })
        );
        return { urls, totalSize };
      };

      // Handle Music upload (Shared logic)
      const uploadMusic = async (currSongs: any[], id: string) => {
        let musicUrl = currSongs[0]?.url || "";
        if (musicUrl.startsWith("blob:")) {
          try {
            const response = await fetch(musicUrl);
            const blob = await response.blob();
            const storageRef = ref(storage, `capsules/${id}/music_${Date.now()}.mp3`);
            await uploadBytes(storageRef, blob);
            musicUrl = await getDownloadURL(storageRef);
          } catch (err) {
            console.error("Music upload failed:", err);
          }
        }
        return musicUrl;
      };

      // OPTIMIZATION & ROBUSTNESS: 
      // If we are in 'final' mode (intent to pay), we save LOCALLY to IndexedDB
      // We DO NOT upload to the server yet to fulfill the request of "only after payment"
      if (activeMode === 'final') {
        const capsuleDraft = {
          trigger,
          name1,
          name2,
          story,
          startDate,
          musicUrl: selectedSongs[0]?.url || "",
          photos: photos,
          data: capsuleData,
          enableRoulette,
          enableScratchOff,
          enableRadar,
          enableSoneto,
          enableMotivos,
          createConstellation,
          signo1,
          signo2,
          radarLocation,
          radarMedia,
          radarMediaType,
          pedidoReveal,
          pedidoType,
          objective,
          motivos
        };
        
        await saveDraftLocally(capsuleId, capsuleDraft);
        setPendingCapsuleId(capsuleId);
        setShowCheckout(true);
        setLoading(false);
        return capsuleId;
      }

      // If we are in ACTIVATE_UPLOAD or ACTIVATE or DEMO mode, we NEED to call Gemini.
      // 1. Upload Photos/Videos to Firebase Storage
      const currentPhotos = activationData?.photos || photos;
      let uploadedPhotoUrls: any[] = [];
      let totalStorageUsed = 0;

      if (activeMode === 'activate_upload' && activationData) {
        showToast("Finalizando upload dos seus arquivos...", "info");
        const urls = await Promise.all(
          currentPhotos.map(async (photo: any, index: number) => {
            if (photo.url.startsWith("http") && !photo.url.startsWith("blob:")) return photo.url; 
            try {
              const response = await fetch(photo.url);
              const blob = await response.blob();
              totalStorageUsed += blob.size;
              const fileExt = photo.type === "video" ? "mp4" : "jpg";
              const fileName = `capsules/${capsuleId}/media_${index}_${Date.now()}.${fileExt}`;
              const storageRef = ref(storage, fileName);
              await uploadBytes(storageRef, blob);
              const finalUrl = await getDownloadURL(storageRef);
              return { url: finalUrl, type: photo.type };
            } catch (err) {
              console.error(`Falha no upload da mídia ${index}:`, err);
              return photo;
            }
          })
        );
        uploadedPhotoUrls = urls;
        
        // Finalize firestore document creation as paid
        const capsuleDoc = {
          id: capsuleId,
          isPaid: true, // Only now it's paid
          createdAt: serverTimestamp(),
          creatorUid: user?.uid,
          creatorEmail: user?.email,
          trigger: activationData.trigger,
          name1: activationData.name1,
          name2: activationData.name2,
          story: activationData.story,
          startDate: activationData.startDate,
          musicUrl: activationData.musicUrl, // Will handle music separately if blob
          photos: uploadedPhotoUrls,
          storageUsage: totalStorageUsed,
          enableRoulette: activationData.enableRoulette,
          enableScratchOff: activationData.enableScratchOff,
          enableRadar: activationData.enableRadar,
          enableSoneto: activationData.enableSoneto,
          enableMotivos: activationData.enableMotivos,
          createConstellation: activationData.createConstellation,
          signo1: activationData.signo1,
          signo2: activationData.signo2,
          radarLocation: activationData.radarLocation,
          radarMedia: activationData.radarMedia,
          radarMediaType: activationData.radarMediaType,
          pedidoReveal: activationData.pedidoReveal,
          pedidoType: activationData.pedidoType,
          objective: activationData.objective,
          motivos: activationData.motivos
        };
        await setDoc(doc(db, "capsules", capsuleId), capsuleDoc);
      } else if (activeMode === 'demo') {
        uploadedPhotoUrls = photos.map(p => p.url);
      } else if (activeMode === 'activate' && activationData) {
        uploadedPhotoUrls = currentPhotos.map((p: any) => p.url);
      }

      // 2. Music Handling (Post-payment)
      let finalMusicUrl = activationData?.musicUrl || (selectedSongs[0]?.url || "");
      if (activeMode === 'activate_upload' && finalMusicUrl.startsWith("blob:")) {
        try {
          const response = await fetch(finalMusicUrl);
          const blob = await response.blob();
          const storageRef = ref(storage, `capsules/${capsuleId}/music_${Date.now()}.mp3`);
          await uploadBytes(storageRef, blob);
          finalMusicUrl = await getDownloadURL(storageRef);
          await setDoc(doc(db, "capsules", capsuleId), { musicUrl: finalMusicUrl }, { merge: true });
        } catch (err) {}
      }

      // 3. AI Generation
      const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY || "" });
      
      const targetTrigger = activationData?.trigger || trigger;
      const targetName1 = activationData?.name1 || name1;
      const targetName2 = activationData?.name2 || name2;
      const targetStory = activationData?.story || story;
      const targetObjective = activationData?.objective || objective;

      let prompt = `Nomes: ${targetName1} e ${targetName2}. Tema: ${targetTrigger}. Objetivo: ${targetObjective}. História: ${targetStory}.`;
      
      if (activationData?.startDate || startDate) {
        prompt += `\nData Principal: ${activationData?.startDate || startDate}.`;
      }

      const aiResponse = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          systemInstruction: `Você é o Copywriter Sênior de um SaaS de presentes digitais premium no Brasil. Retorne JSON estruturado.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              tema_visual: {
                type: Type.OBJECT,
                properties: {
                  cor_fundo_hex: { type: Type.STRING },
                  cor_texto_hex: { type: Type.STRING },
                  vibe: { type: Type.STRING },
                },
                required: ["cor_fundo_hex", "cor_texto_hex", "vibe"],
              },
              herói: {
                type: Type.OBJECT,
                properties: {
                  titulo: { type: Type.STRING },
                  subtitulo: { type: Type.STRING },
                },
                required: ["titulo", "subtitulo"],
              },
              papel: {
                type: Type.OBJECT,
                properties: {
                  titulo_envelope: { type: Type.STRING },
                  paragrafo_1: { type: Type.STRING },
                  paragrafo_2: { type: Type.STRING },
                },
                required: ["titulo_envelope", "paragrafo_1", "paragrafo_2"],
              },
              contador: {
                type: Type.OBJECT,
                properties: {
                  prefixo: { type: Type.STRING },
                  sufixo: { type: Type.STRING },
                },
                required: ["prefixo", "sufixo"],
              },
              legendas_fotos: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ["tema_visual", "herói", "papel", "contador", "legendas_fotos"],
          },
        },
      });

      const aiData = JSON.parse(aiResponse.text || "{}") as CapsuleData;
      
      if (activeMode === 'activate' && activationData) {
        await setDoc(doc(db, "capsules", capsuleId), {
          data: aiData,
          photos: uploadedPhotoUrls.map((url, i) => (typeof url === 'string' ? {url, type: activationData.photos[i].type} : url))
        }, { merge: true });
      }

      setCapsuleData(aiData);
      setPhotos(uploadedPhotoUrls.map((url, i) => (typeof url === 'string' ? {url, type: (activationData?.photos?.[i]?.type || photos[i]?.type || "image")} : url)));
      setStep("preview");
      window.scrollTo(0, 0);
      return capsuleId;
    } catch (error) {
      console.error("Erro ao gerar cápsula:", error);
      showToast("Erro na geração. Tente novamente.", "error");
    } finally {
      setLoading(false);
    }
  };

  const getSpotifyEmbedUrl = (url: string) => {
    if (!url) return "";
    const match = url.match(/track\/([a-zA-Z0-9]+)/);
    if (match && match[1]) {
      return `https://open.spotify.com/embed/track/${match[1]}`;
    }
    return "";
  };

  const nextStory = () => {
    if (currentStoryIndex < photos.length - 1) {
      setCurrentStoryIndex(currentStoryIndex + 1);
    }
  };

  const prevStory = () => {
    if (currentStoryIndex > 0) {
      setCurrentStoryIndex(currentStoryIndex - 1);
    }
  };

  const getDateLabel = () => {
    switch (trigger) {
      case "Romance": return "Data de Início do Namoro/Casamento";
      case "Pedido": return pedidoType === "Casamento" ? "Data de Início do Namoro" : "Data";
      case "Amizade": return "Desde quando são amigos?";
      case "Mãe": return "Data de Nascimento da Mãe ou Data Especial";
      case "Mulher": return "Data Especial";
      default: return "Data Importante";
    }
  };

  const isRomanticTheme = trigger === "Romance" || trigger === "Pedido";
  const isFriendshipTheme = trigger === "Amizade";
  const isMotherTheme = trigger === "Mãe";

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/30 to-slate-100 font-sans text-slate-900 overflow-x-hidden">
      {/* Auth & Navigation */}
      {view !== "preview" && (
        <div className="fixed right-4 top-4 z-50 flex items-center gap-2">
          {isAuthReady && (
            user ? (
              <div className="flex items-center gap-2">
                {isAdminView && (
                  <button 
                    onClick={() => setView("admin")}
                    className="rounded-full bg-amber-500 px-4 py-2 text-xs font-bold text-white shadow-lg hover:bg-amber-600 transition-all"
                  >
                    Admin
                  </button>
                )}
                <button 
                  onClick={() => setView("dashboard")}
                  className="rounded-full bg-white/80 px-4 py-2 text-xs font-bold text-indigo-600 shadow-lg backdrop-blur-md border border-indigo-100 hover:bg-indigo-50 transition-all"
                >
                  Meus Envelopes
                </button>
                <div className="flex items-center gap-2 rounded-full bg-white/80 p-1 pr-4 shadow-lg backdrop-blur-md border border-slate-200">
                  <img src={user.photoURL || ""} alt="" className="h-8 w-8 rounded-full" />
                  <span className="text-xs font-bold text-slate-700 hidden sm:inline">{user.displayName?.split(' ')[0]}</span>
                  <button onClick={() => logout()} className="ml-2 text-slate-400 hover:text-red-500 transition-colors">
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              <button 
                onClick={() => signInWithGoogle()}
                className="flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-xs font-bold text-indigo-600 shadow-lg backdrop-blur-md border border-indigo-100 hover:bg-indigo-50 transition-all"
              >
                <LogIn className="h-4 w-4" />
                Entrar
              </button>
            )
          )}
        </div>
      )}

      <AnimatePresence mode="wait">
        {view === "admin" ? (
          <motion.div key="admin" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-24">
            <div className="flex items-center justify-between gap-4 mb-10">
              <button onClick={() => setView("form")} className="p-2 rounded-full bg-white shadow-sm border border-slate-200 text-slate-500 hover:text-slate-900 transition-colors">
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 bg-slate-100/50 px-3 py-1.5 rounded-full border border-slate-100">
                <div className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
                SISTEMA ONLINE
              </div>
            </div>

            {/* Admin Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tokens Totais</p>
                  <KeyRound className="h-4 w-4 text-indigo-400" />
                </div>
                <p className="text-xl font-black text-slate-900">
                  {allCapsules.reduce((acc, c) => acc + (c.tokenUsage?.total || 0), 0).toLocaleString()}
                </p>
              </div>
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Custo Operacional</p>
                  <div className="h-4 w-4 rounded-full bg-green-100 flex items-center justify-center">
                    <span className="text-[10px] font-bold text-green-600">$</span>
                  </div>
                </div>
                <p className="text-xl font-black text-green-600">
                  R$ {allCapsules.reduce((acc, c) => acc + (c.tokenUsage?.costBrl || 0), 0).toFixed(2)}
                </p>
              </div>
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Storage Ativo</p>
                  <Database className="h-4 w-4 text-amber-400" />
                </div>
                <p className="text-xl font-black text-slate-900">
                  {((allCapsules.reduce((acc, c) => acc + (c.storageUsage || 0), 0) + globalMusic.reduce((acc, m) => acc + (m.fileSize || 0), 0)) / (1024 * 1024)).toFixed(2)} <span className="text-xs font-normal text-slate-400">MB</span>
                </p>
              </div>
            </div>

            {/* Tabs Navigation */}
            <div className="flex gap-6 mb-8 border-b border-slate-200 overflow-x-auto no-scrollbar">
              <button 
                onClick={() => setAdminTab("capsules")}
                className={`pb-4 text-xs font-bold uppercase tracking-widest transition-all whitespace-nowrap ${adminTab === "capsules" ? "border-b-2 border-indigo-600 text-indigo-600" : "text-slate-400 hover:text-slate-600"}`}
              >
                Cápsulas ({allCapsules.length})
              </button>
              <button 
                onClick={() => setAdminTab("users")}
                className={`pb-4 text-xs font-bold uppercase tracking-widest transition-all whitespace-nowrap ${adminTab === "users" ? "border-b-2 border-indigo-600 text-indigo-600" : "text-slate-400 hover:text-slate-600"}`}
              >
                Usuários ({adminUsers.length})
              </button>
              <button 
                onClick={() => setAdminTab("music")}
                className={`pb-4 text-xs font-bold uppercase tracking-widest transition-all whitespace-nowrap ${adminTab === "music" ? "border-b-2 border-indigo-600 text-indigo-600" : "text-slate-400 hover:text-slate-600"}`}
              >
                Biblioteca ({globalMusic.length})
              </button>
              <button 
                onClick={() => setAdminTab("experiences")}
                className={`pb-4 text-xs font-bold uppercase tracking-widest transition-all whitespace-nowrap ${adminTab === "experiences" ? "border-b-2 border-indigo-600 text-indigo-600" : "text-slate-400 hover:text-slate-600"}`}
              >
                Experiências ({experienceTemplates.length})
              </button>
            </div>

            {adminTab === "capsules" ? (
              <div className="grid gap-3">
                {allCapsules.map(c => (
                  <div key={c.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl bg-white p-5 shadow-sm border border-slate-100 hover:border-indigo-200 transition-colors">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-bold text-slate-900">{c.name1} & {c.name2}</p>
                        <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded ${c.isPaid ? 'bg-green-100 text-green-600' : 'bg-slate-100 text-slate-400'}`}>
                          {c.isPaid ? 'Ativo' : 'Preview'}
                        </span>
                      </div>
                      <p className="text-[10px] font-medium text-slate-400 truncate max-w-[250px]">{c.creatorEmail}</p>
                      <div className="flex flex-wrap gap-2 mt-3">
                        <div className="flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-md border border-slate-100">
                          <Wand2 className="h-3 w-3 text-indigo-400" />
                          <span className="text-[10px] font-mono font-bold text-slate-600">R$ {c.tokenUsage?.costBrl?.toFixed(3) || '0.000'}</span>
                        </div>
                        <div className="flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-md border border-slate-100">
                          <Database className="h-3 w-3 text-amber-400" />
                          <span className="text-[10px] font-mono font-bold text-slate-600">{((c.storageUsage || 0) / 1024).toFixed(0)} KB</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <button 
                        onClick={() => handleViewCapsule(c, "admin")}
                        className="p-2.5 text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors border border-transparent hover:border-indigo-100"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button 
                        onClick={() => {
                          setConfirmModal({
                            show: true,
                            title: "Apagar Cápsula",
                            message: "Tem certeza que deseja apagar esta cápsula permanentemente?",
                            onConfirm: async () => {
                              setLoading(true);
                              try {
                                // 1. Cleanup Storage Media
                                if (c.photos && Array.isArray(c.photos)) {
                                  for (const photoUrl of c.photos) {
                                    if (typeof photoUrl === 'string' && photoUrl.includes('firebasestorage.googleapis.com')) {
                                      try {
                                        const fileRef = ref(storage, photoUrl);
                                        await deleteObject(fileRef);
                                      } catch (e) {
                                        console.warn("Could not delete storage file:", e);
                                      }
                                    }
                                  }
                                }

                                // 2. Cleanup Capsule Music if it's specifically for this capsule 
                                // (Logic: if the URL contains the capsule ID, it's private)
                                if (c.musicUrl && c.musicUrl.includes(`capsules/${c.id}`)) {
                                  try {
                                    const musicRef = ref(storage, c.musicUrl);
                                    await deleteObject(musicRef);
                                  } catch (e) {
                                    console.warn("Could not delete storage music:", e);
                                  }
                                }

                                await deleteDoc(doc(db, "capsules", c.id));
                                fetchAllCapsules();
                                showToast("Cápsula apagada com sucesso!", "success");
                              } catch (err) {
                                showToast("Erro ao apagar cápsula.", "error");
                              } finally {
                                setLoading(false);
                              }
                              setConfirmModal(prev => ({ ...prev, show: false }));
                            }
                          });
                        }}
                        className="p-2.5 text-red-500 hover:bg-red-50 rounded-xl transition-colors border border-transparent hover:border-red-100"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : adminTab === "users" ? (
              <div className="grid gap-3">
                {adminUsers.map(u => (
                  <div key={u.email} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl bg-white p-5 shadow-sm border border-slate-100">
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-black text-sm">
                        {u.email[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">{u.email}</p>
                        <p className="text-[10px] text-slate-400 font-medium">Última atividade: {new Date(u.lastActive?.seconds * 1000).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Cápsulas</p>
                        <p className="text-sm font-black text-slate-900">{u.capsules}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Gasto IA</p>
                        <p className="text-sm font-black text-green-600">R$ {u.totalCost.toFixed(2)}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : adminTab === "music" ? (
              <div className="space-y-6">
                <div className="flex justify-end">
                  <button 
                    disabled={loading}
                    onClick={() => musicInputRef.current?.click()}
                    className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-95 disabled:opacity-50"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> Enviando...
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4" /> Enviar Música
                      </>
                    )}
                  </button>
                </div>
                <div className="grid gap-3">
                  {globalMusic.map(m => (
                    <div key={m.id} className="flex items-center justify-between rounded-xl bg-white p-5 shadow-sm border border-slate-100">
                      <div className="flex items-center gap-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                          <Music className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{m.title}</p>
                          <p className="text-[10px] text-slate-400 font-medium">Enviado por: {m.uploadedBy || 'Sistema'}</p>
                          <div className="flex items-center gap-1.5 mt-1.5">
                            <Database className="h-3 w-3 text-slate-300" />
                            <span className="text-[10px] font-mono font-bold text-slate-500">{((m.fileSize || 0) / 1024).toFixed(0)} KB</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => {
                            const audio = new Audio(m.url);
                            audio.play();
                          }}
                          className="p-2.5 text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors border border-transparent hover:border-indigo-100"
                        >
                          <Play className="h-4 w-4" />
                        </button>
                        <button 
                          onClick={() => {
                            setConfirmModal({
                              show: true,
                              title: "Apagar Música",
                              message: "Deseja apagar esta música da biblioteca global?",
                              onConfirm: async () => {
                                try {
                                  await deleteDoc(doc(db, "global_music", m.id));
                                  fetchGlobalMusic();
                                  showToast("Música removida!", "success");
                                } catch (err) {
                                  showToast("Erro ao remover música.", "error");
                                }
                                setConfirmModal(prev => ({ ...prev, show: false }));
                              }
                            });
                          }}
                          className="p-2.5 text-red-500 hover:bg-red-50 rounded-xl transition-colors border border-transparent hover:border-red-100"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex justify-end gap-3">
                  <button 
                    onClick={() => {
                      setConfirmModal({
                        show: true,
                        title: "Restaurar Padrões",
                        message: "Isso irá sobrescrever todos os templates atuais pelos padrões do sistema. Continuar?",
                        onConfirm: async () => {
                          const defaults = [
                            {
                              category: "Romance",
                              options: ["Ir ao Cinema", "Jantar Romântico", "Piquenique", "Noite de Jogos", "Viagem Surpresa", "Massagem", "Cozinhar Juntos", "Observar as Estrelas"],
                              prizes: ["Vale 1 Desejo Livre", "Café na Cama", "Massagem de 30 min", "Vale um Beijo Apaixonado", "Você escolhe o filme hoje", "Vale um jantar feito por mim"]
                            },
                            {
                              category: "Amizade",
                              options: ["Ir ao Cinema", "Noite de Pizza", "Jogar Videogame", "Passeio no Parque", "Viagem de Bate-Volta", "Noite de Jogos de Tabuleiro", "Cozinhar Juntos", "Fazer uma Trilha", "Ir a um Show", "Dia de Praia/Piscina", "Maratona de Séries", "Ir a um Museu"],
                              prizes: ["Vale uma Pizza", "Vale um Cinema", "Vale um Rolê", "Vale um Game", "Vale um Abraço", "Vale uma Cerveja/Refri"]
                            },
                            {
                              category: "Mãe",
                              options: ["Almoço em Família", "Dia de Spa", "Maratona de Filmes", "Cozinhar Juntos", "Passeio no Parque", "Café da Tarde Especial", "Viagem em Família", "Noite de Jogos", "Fazer um Piquenique", "Visitar um Lugar Especial", "Dia de Compras", "Workshop de Artesanato"],
                              prizes: ["Vale um Almoço Especial", "Dia de Rainha", "Vale um Abraço Gigante", "Vale uma Faxina Completa", "Vale um Passeio Juntos", "Vale um Presente Surpresa"]
                            }
                          ];
                          
                          try {
                            for (const d of defaults) {
                              await setDoc(doc(db, "experience_templates", d.category.toLowerCase()), {
                                ...d,
                                updatedAt: serverTimestamp()
                              });
                            }
                            showToast("Padrões restaurados!", "success");
                            setTimeout(() => window.location.reload(), 1000);
                          } catch (e) {
                            console.error(e);
                            showToast("Erro ao restaurar padrões.", "error");
                          }
                          setConfirmModal(prev => ({ ...prev, show: false }));
                        }
                      });
                    }}
                    className="flex items-center gap-2 rounded-xl bg-slate-100 px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-200 transition-all active:scale-95"
                  >
                    <RefreshCw className="h-4 w-4" /> Restaurar Padrões
                  </button>
                  <button 
                    onClick={() => setShowNewTemplateModal(true)}
                    className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-95"
                  >
                    <Plus className="h-4 w-4" /> Novo Template
                  </button>
                </div>
                <div className="grid gap-4">
                  {experienceTemplates.map(t => (
                    <div key={t.id} className="rounded-2xl bg-white p-6 shadow-sm border border-slate-100">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-bold text-lg text-slate-900">{t.category}</h3>
                        <button 
                          onClick={() => {
                            setConfirmModal({
                              show: true,
                              title: "Apagar Template",
                              message: "Deseja apagar este template de experiência?",
                              onConfirm: async () => {
                                try {
                                  await deleteDoc(doc(db, "experience_templates", t.id));
                                  showToast("Template removido!", "success");
                                  setTimeout(() => window.location.reload(), 1000);
                                } catch (err) {
                                  showToast("Erro ao remover template.", "error");
                                }
                                setConfirmModal(prev => ({ ...prev, show: false }));
                              }
                            });
                          }}
                          className="text-red-500 hover:bg-red-50 p-2 rounded-lg"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Opções da Roleta</p>
                          <div className="flex flex-wrap gap-2">
                            {t.options.map((o: string, i: number) => (
                              <span key={i} className="px-2 py-1 bg-indigo-50 text-indigo-600 rounded-md text-[10px] font-medium">{o}</span>
                            ))}
                          </div>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Prêmios da Raspadinha</p>
                          <div className="flex flex-wrap gap-2">
                            {t.prizes.map((p: string, i: number) => (
                              <span key={i} className="px-2 py-1 bg-amber-50 text-amber-600 rounded-md text-[10px] font-medium">{p}</span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        ) : view === "dashboard" ? (
          <motion.div key="dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mx-auto max-w-4xl px-6 py-24">
            <div className="flex items-center justify-between mb-12">
              <button onClick={() => setView("form")} className="flex items-center gap-2 text-slate-500 hover:text-slate-900">
                <ArrowLeft className="h-5 w-5" /> Voltar
              </button>
              <h1 className="text-3xl font-bold">Meus Envelopes</h1>
            </div>
            {userCapsules.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-slate-200">
                <MailOpen className="mx-auto h-12 w-12 text-slate-300 mb-4" />
                <p className="text-slate-500">Você ainda não criou nenhum envelope.</p>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2">
                {userCapsules.map(c => (
                  <div key={c.id} className="group relative overflow-hidden rounded-3xl bg-white p-6 shadow-xl border border-slate-100 transition-all hover:scale-[1.02]">
                    <div className="mb-4 flex items-center justify-between">
                      <div className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${c.isPaid ? 'bg-green-100 text-green-600' : 'bg-amber-100 text-amber-600'}`}>
                        {c.isPaid ? (c.plan === 'lifetime' ? 'Vitalício' : 'Ativo') : 'Pendente'}
                      </div>
                      <p className="text-[10px] text-slate-400">{new Date(c.createdAt?.seconds * 1000).toLocaleDateString()}</p>
                    </div>
                    <h3 className="text-xl font-bold text-slate-800 mb-1">{c.name1} & {c.name2}</h3>
                    <p className="text-sm text-slate-500 mb-6">{c.trigger}</p>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => handleViewCapsule(c, "dashboard")}
                        className="flex-1 rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white hover:bg-indigo-700 transition-all font-sans"
                      >
                        Ver Envelope
                      </button>
                      <button 
                        onClick={() => {
                          setConfirmModal({
                            show: true,
                            title: "Apagar Envelope",
                            message: "Deseja apagar este envelope permanentemente?",
                            onConfirm: async () => {
                              setLoading(true);
                              try {
                                // Cleanup Storage Media
                                if (c.photos && Array.isArray(c.photos)) {
                                  for (const photoUrl of c.photos) {
                                    if (typeof photoUrl === 'string' && photoUrl.includes('firebasestorage.googleapis.com')) {
                                      try { await deleteObject(ref(storage, photoUrl)); } catch(e) {}
                                    }
                                  }
                                }
                                if (c.musicUrl && c.musicUrl.includes(`capsules/${c.id}`)) {
                                  try { await deleteObject(ref(storage, c.musicUrl)); } catch(e) {}
                                }
                                await deleteDoc(doc(db, "capsules", c.id));
                                fetchUserCapsules();
                                showToast("Envelope apagado!", "success");
                              } catch (err) {
                                showToast("Erro ao apagar.", "error");
                              } finally {
                                setLoading(false);
                              }
                              setConfirmModal(prev => ({ ...prev, show: false }));
                            }
                          });
                        }}
                        className="p-3 text-red-500 hover:bg-red-50 rounded-xl transition-colors border border-slate-100"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      {!c.isPaid && (
                        <button 
                          onClick={() => {
                            setPendingCapsuleId(c.id);
                            setShowCheckout(true);
                          }}
                          className="rounded-xl bg-amber-500 px-4 py-3 text-white hover:bg-amber-600"
                        >
                          <Lock className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        ) : step === "form" ? (
          <motion.div
            key="form"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="mx-auto max-w-3xl px-6 py-12 sm:py-20"
          >
            <header className="mb-12 text-center">
              <div className="relative inline-block mb-2">
                {/* Floating Particles/Artistic Effects - GPU Optimized */}
                {[...Array(12)].map((_, i) => (
                  <motion.div
                    key={i}
                    animate={{
                      y: [0, -40, 0],
                      x: [0, i % 2 === 0 ? 20 : -20, 0],
                      opacity: [0, 1, 0],
                      scale: [0, 1.2, 0],
                    }}
                    transition={{
                      duration: 3 + i * 0.5,
                      repeat: Infinity,
                      delay: i * 0.5,
                    }}
                    className="absolute h-2 w-2 bg-indigo-500 rounded-full blur-[1px] z-20 will-change-transform"
                    style={{
                      top: `${10 + Math.random() * 80}%`,
                      left: `${10 + Math.random() * 80}%`,
                    }}
                  />
                ))}

                <img 
                  src="https://bancodedados-five.vercel.app/1000614996-Photoroom.png" // Jessy Koala Logo
                  alt="Jessy" 
                  className="relative z-10 mx-auto h-64 sm:h-72 object-contain drop-shadow-2xl transition-transform hover:scale-105 duration-500"
                  referrerPolicy="no-referrer"
                />
              </div>
              <h1 className="mb-4 font-serif text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-tight romantic:text-white">
                Crie uma Surpresa Inesquecível em <span className="text-indigo-600 romantic:text-rose-300">Menos de 1 Minuto</span>
              </h1>
              <p className="text-lg text-slate-600 font-medium max-w-2xl mx-auto mb-8 romantic:text-rose-100/90">
                A tecnologia a favor do carinho. Transforme sua história em uma experiência digital única, interativa e emocionante. Surpreenda quem você ama com a Jessy.
              </p>
            </header>

            <form 
              onSubmit={(e) => {
                e.preventDefault();
                if (isFormValid) {
                  setShowGenerationChoice(true);
                } else {
                  showToast("Por favor, preencha todos os campos obrigatórios.", "error");
                }
              }} 
              className="space-y-10 rounded-[2.5rem] bg-white/80 p-8 sm:p-12 shadow-2xl shadow-indigo-200/50 backdrop-blur-xl border border-white transition-colors duration-700 romantic:bg-black/20 romantic:shadow-rose-950/50 romantic:border-white/10"
            >
              {/* Trigger Selector */}
              <div>
                <label className="mb-4 block text-sm font-bold uppercase tracking-widest text-slate-400 romantic:text-rose-200/70">
                  Qual é a ocasião?
                </label>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {triggers.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        handleInteraction();
                        setTrigger(t);
                        setStartDate("");
                        if (t !== "Romance") {
                          setEnableRoulette(false);
                          setEnableScratchOff(false);
                          setEnableRadar(false);
                        }
                      }}
                      className={`rounded-2xl px-4 py-3.5 text-sm font-semibold transition-all ${
                        trigger === t
                          ? "bg-indigo-600 text-white shadow-xl shadow-indigo-900/20 scale-105 romantic:bg-rose-500 romantic:shadow-rose-900/50"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200 romantic:bg-white/10 romantic:text-rose-200 romantic:hover:bg-white/20"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                {/* Pedido Sub-options */}
                <AnimatePresence>
                  {trigger === "Pedido" && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden mt-4"
                    >
                      <label className="mb-3 block text-xs font-bold uppercase tracking-widest text-slate-400 romantic:text-rose-200/70">
                        Tipo de Pedido
                      </label>
                      <div className="flex gap-3 mb-8">
                        <button
                          type="button"
                          onClick={() => { setPedidoType("Namoro"); setStartDate(""); }}
                          className={`flex-1 rounded-2xl px-4 py-3 text-sm font-semibold transition-all border ${
                            pedidoType === "Namoro"
                              ? "border-rose-400 bg-rose-50 text-rose-700 shadow-sm romantic:bg-rose-500/20 romantic:text-white"
                              : "border-slate-200 bg-white/50 text-slate-600 hover:border-rose-300 romantic:border-white/10 romantic:bg-white/5 romantic:text-rose-200 romantic:hover:border-white/30"
                          }`}
                        >
                          Namoro
                        </button>
                        <button
                          type="button"
                          onClick={() => setPedidoType("Casamento")}
                          className={`flex-1 rounded-2xl px-4 py-3 text-sm font-semibold transition-all border ${
                            pedidoType === "Casamento"
                              ? "border-rose-400 bg-rose-50 text-rose-700 shadow-sm romantic:bg-rose-500/20 romantic:text-white"
                              : "border-slate-200 bg-white/50 text-slate-600 hover:border-rose-300 romantic:border-white/10 romantic:bg-white/5 romantic:text-rose-200 romantic:hover:border-white/30"
                          }`}
                        >
                          Casamento
                        </button>
                      </div>

                      <label className="mb-4 block text-sm font-bold uppercase tracking-widest text-slate-400 romantic:text-rose-200/70">
                        Como você quer revelar o pedido?
                      </label>
                      <div className="grid grid-cols-1 gap-3">
                        {[
                          { id: "simples", title: "Coração Pulsante", desc: "Um coração animado na tela. Ao tocar nele, a grande pergunta aparece de forma elegante." },
                          { id: "sincronia", title: "Sincronia de Corações", desc: "A pessoa precisa manter o dedo pressionado para 'sincronizar os batimentos' antes da revelação." },
                          { id: "divertido", title: "Baús da Sorte", desc: "Aparecem 3 presentes. A pessoa escolhe um, ele se abre e revela o pedido surpresa." },
                          { id: "caixinha_veludo", title: "Caixinha de Veludo", desc: "Uma caixinha de aliança realista. A pessoa precisa deslizar para cima para abrir e ver o anel." },
                          { id: "magico", title: "Estrela Cadente", desc: "Um fundo noturno com uma estrela brilhante. A pessoa toca para 'fazer um pedido' e a pergunta surge." },
                          { id: "misterioso", title: "Mensagem Secreta", desc: "A pergunta aparece totalmente borrada. A pessoa precisa clicar no botão 'Revelar' para conseguir ler." },
                        ].map(opt => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setPedidoReveal(opt.id as any)}
                            className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all ${
                              pedidoReveal === opt.id
                                ? "border-rose-400 bg-rose-50 shadow-sm romantic:bg-rose-500/20"
                                : "border-slate-200 bg-white/50 hover:border-rose-300 romantic:border-white/10 romantic:bg-white/5 romantic:hover:border-white/30"
                            }`}
                          >
                            <span className={`font-bold ${pedidoReveal === opt.id ? "text-rose-700 romantic:text-white" : "text-slate-700 romantic:text-rose-200"}`}>{opt.title}</span>
                            <span className="text-xs text-slate-500 mt-1 romantic:text-rose-300/70">{opt.desc}</span>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Objetivo Selector */}
                {trigger !== "Pedido" && (
                  <div className="mt-8">
                    <label className="mb-3 block text-sm font-bold uppercase tracking-widest text-slate-400">
                      Objetivo / Encerramento
                    </label>
                    <select
                      value={objective}
                      onChange={(e) => setObjective(e.target.value)}
                      className="w-full rounded-2xl border border-slate-200 p-4 outline-none transition-all focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/20 bg-white/50 text-slate-700 font-medium"
                    >
                      {trigger === "Amizade" ? (
                        <>
                          <option value="Aniversário do(a) melhor amigo(a)">Aniversário do(a) melhor amigo(a)</option>
                          <option value="Agradecimento por tudo">Agradecimento por tudo</option>
                          <option value="Recordação de momentos">Recordação de momentos</option>
                          <option value="Surpresa de amizade">Surpresa de amizade</option>
                        </>
                      ) : trigger === "Mãe" ? (
                        <>
                          <option value="Dia das Mães">Dia das Mães</option>
                          <option value="Aniversário da Mãe">Aniversário da Mãe</option>
                          <option value="Homenagem Especial">Homenagem Especial</option>
                          <option value="Agradecimento">Agradecimento</option>
                        </>
                      ) : (
                        <>
                          <option value="Aniversário de namoro">Aniversário de namoro</option>
                          <option value="Aniversário de casamento">Aniversário de casamento</option>
                          <option value="Dia dos namorados">Dia dos namorados</option>
                          <option value="Valentine's Day">Valentine's Day</option>
                        </>
                      )}
                    </select>
                  </div>
                )}

                {trigger === "Amizade" && (
                  <div className="mt-8 grid gap-6 sm:grid-cols-2">
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      <label className="mb-3 block text-sm font-bold uppercase tracking-widest text-slate-400">
                        Nível de Afinidade
                      </label>
                      <select
                        value={affinityLevel}
                        onChange={(e) => setAffinityLevel(e.target.value as any)}
                        className="w-full rounded-2xl border border-slate-200 p-4 outline-none transition-all focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/20 bg-white/50 text-slate-700 font-medium"
                      >
                        <option value="Colega">Colega</option>
                        <option value="Amigo">Amigo</option>
                        <option value="Melhor Amigo">Melhor Amigo</option>
                        <option value="Quase Irmão/Irmã">Quase Irmão/Irmã</option>
                      </select>
                    </motion.div>
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.1 }}
                    >
                      <label className="mb-3 block text-sm font-bold uppercase tracking-widest text-slate-400">
                        Tom da Linguagem
                      </label>
                      <select
                        value={friendshipTone}
                        onChange={(e) => setFriendshipTone(e.target.value as any)}
                        className="w-full rounded-2xl border border-slate-200 p-4 outline-none transition-all focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/20 bg-white/50 text-slate-700 font-medium"
                      >
                        <option value="Misto">Misto (Equilibrado)</option>
                        <option value="Homem para Homem">Homem para Homem (Parceria)</option>
                        <option value="Mulher para Mulher">Mulher para Mulher (Cumplicidade)</option>
                      </select>
                    </motion.div>
                  </div>
                )}
              </div>

              {/* Names */}
              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-700 romantic:text-rose-100">
                    {trigger === "Mãe" ? "Nome da Mãe" : "Seu Nome"} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    required
                    type="text"
                    value={name1}
                    onFocus={handleInteraction}
                    onChange={(e) => setName1(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-white/50 px-5 py-4 font-medium focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/20 outline-none transition-all romantic:border-white/20 romantic:bg-white/5 romantic:text-white romantic:placeholder-rose-200/50"
                    placeholder={trigger === "Mãe" ? "Ex: Maria" : "Ex: João"}
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-700 romantic:text-rose-100">
                    {trigger === "Mãe" ? "Seu Nome" : "Nome dele(a)"} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    required
                    type="text"
                    value={name2}
                    onFocus={handleInteraction}
                    onChange={(e) => setName2(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-white/50 px-5 py-4 font-medium focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/20 outline-none transition-all romantic:border-white/20 romantic:bg-white/5 romantic:text-white romantic:placeholder-rose-200/50"
                    placeholder={trigger === "Mãe" ? "Ex: João" : "Ex: Maria"}
                  />
                </div>
              </div>

              {/* Date Field */}
              {!(trigger === "Pedido" && pedidoType === "Namoro") && (
                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-700 romantic:text-rose-100">{getDateLabel()} <span className="text-rose-500">*</span></label>
                  <div className="relative">
                    <Calendar className="absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400 romantic:text-rose-300/50" />
                    <input
                      required
                      type="date"
                      value={startDate}
                      onFocus={handleInteraction}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full rounded-2xl border border-slate-200 bg-white/50 py-4 pl-14 pr-5 font-medium focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/20 outline-none transition-all romantic:border-white/20 romantic:bg-white/5 romantic:text-white"
                    />
                  </div>
                </div>
              )}

              {/* Story */}
              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700 romantic:text-rose-100">
                  {trigger === "Pedido" 
                    ? (pedidoType === "Casamento" ? "A História de Vocês" : "O que levou a esse pedido?") 
                    : trigger === "Mãe"
                    ? "Homenagem para sua Mãe"
                    : "Conte a história de vocês"} <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  value={story}
                  onFocus={handleInteraction}
                  onChange={(e) => setStory(e.target.value)}
                  rows={4}
                  className="w-full rounded-2xl border border-slate-200 bg-white/50 px-5 py-4 font-medium focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/20 outline-none transition-all resize-none romantic:border-white/20 romantic:bg-white/5 romantic:text-white romantic:placeholder-rose-200/50"
                  placeholder={
                    trigger === "Pedido"
                      ? (pedidoType === "Casamento" 
                          ? "Conte a jornada de vocês até aqui. Como se conheceram? Quais foram os momentos mais marcantes? O que faz você ter certeza de que é com essa pessoa que quer passar o resto da vida?"
                          : "Como vocês se conheceram? O que chamou sua atenção? Quais foram os momentos especiais que fizeram você perceber que queria algo mais sério?")
                      : trigger === "Mãe"
                      ? "Conte um pouco sobre sua mãe. Quais as melhores lembranças que você tem com ela? O que ela representa na sua vida?"
                      : "Como se conheceram? Qual o momento mais marcante? O que torna essa conexão especial?"
                  }
                />
                <p className="mt-2 text-xs font-medium text-slate-400 romantic:text-rose-300/70">
                  {trigger === "Mãe" ? "Mínimo de 3 linhas para uma homenagem emocionante." : "Mínimo de 3 linhas para um resultado mágico."}
                </p>
              </div>

              {/* Extra Features */}
              <div className="space-y-4 rounded-2xl bg-slate-50 p-6 border border-slate-100 romantic:bg-black/20 romantic:border-white/10">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 romantic:text-rose-200/70">Experiências Extras <span className="text-red-500">*</span></h3>
                  <span className={`text-xs font-bold px-2 py-1 rounded-md ${selectedExperiencesCount < 2 ? 'bg-amber-100 text-amber-600 romantic:bg-amber-500/20 romantic:text-amber-200' : 'bg-green-100 text-green-600 romantic:bg-green-500/20 romantic:text-green-200'}`}>
                    {selectedExperiencesCount}/2 selecionadas
                  </span>
                </div>
                <p className="text-xs text-slate-500 mb-4 romantic:text-rose-200/70">Escolha pelo menos 2 experiências (incluindo fotos) para enriquecer a cápsula.</p>
                
                <div className="space-y-3">
                  {(trigger === "Romance" || trigger === "Pedido" || trigger === "Amizade" || trigger === "Mãe") && (
                    <>
                      {/* Roleta */}
                      {trigger !== "Pedido" && (
                        <div className={`rounded-2xl border transition-all ${enableRoulette ? 'border-indigo-400 bg-indigo-50/50' : 'border-slate-200 bg-white/50 hover:border-indigo-300'}`}>
                          <div className="flex items-center justify-between p-4 cursor-pointer gap-4" onClick={() => setEnableRoulette(!enableRoulette)}>
                            <div className="flex items-center gap-3">
                              <div className={`p-2 rounded-xl shrink-0 ${enableRoulette ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-500'}`}>
                                <Dices className="h-5 w-5" />
                              </div>
                              <span className="font-bold text-slate-700 leading-tight">
                                {trigger === "Amizade" ? "Roleta de Rolês" : trigger === "Mãe" ? "Momentos em Família" : "Roleta do Romance"}
                              </span>
                            </div>
                            <div className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${enableRoulette ? 'bg-indigo-500' : 'bg-slate-200'}`}>
                              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm ${enableRoulette ? 'translate-x-6' : 'translate-x-1'}`} />
                            </div>
                          </div>
                          <AnimatePresence>
                            {enableRoulette && (
                              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                                <div className="px-4 pb-4 pt-2 border-t border-indigo-100/50">
                                  <p className="text-sm font-medium text-slate-500">
                                    {trigger === "Amizade" 
                                      ? "Uma roleta interativa com opções de passeios e atividades para fazerem juntos. Gira com efeitos sonoros e solta fogos!" 
                                      : trigger === "Mãe"
                                        ? "Uma roleta interativa com momentos especiais para passar com sua mãe. Gira com efeitos sonoros e solta fogos!"
                                        : "Uma roleta interativa com opções de encontros românticos. Gira com efeitos sonoros e solta fogos de artifício quando para!"}
                                  </p>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      )}

                      {/* Raspadinha */}
                      {trigger !== "Pedido" && (
                        <div className={`rounded-2xl border transition-all ${enableScratchOff ? 'border-indigo-400 bg-indigo-50/50' : 'border-slate-200 bg-white/50 hover:border-indigo-300'}`}>
                          <div className="flex items-center justify-between p-4 cursor-pointer gap-4" onClick={() => setEnableScratchOff(!enableScratchOff)}>
                            <div className="flex items-center gap-3">
                              <div className={`p-2 rounded-xl shrink-0 ${enableScratchOff ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-500'}`}>
                                <Ticket className="h-5 w-5" />
                              </div>
                              <span className="font-bold text-slate-700 leading-tight">
                                {trigger === "Amizade" ? "Raspadinha da Amizade" : trigger === "Mãe" ? "Mimo para Mamãe" : "Raspadinha do Amor"}
                              </span>
                            </div>
                            <div className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${enableScratchOff ? 'bg-indigo-500' : 'bg-slate-200'}`}>
                              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm ${enableScratchOff ? 'translate-x-6' : 'translate-x-1'}`} />
                            </div>
                          </div>
                          <AnimatePresence>
                            {enableScratchOff && (
                              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                                <div className="px-4 pb-4 pt-2 border-t border-indigo-100/50">
                                  <p className="text-sm font-medium text-slate-500">
                                    {trigger === "Amizade"
                                      ? "Uma área prateada digital para a pessoa raspar e revelar um 'vale-amizade' (ex: Vale um cinema, Vale uma pizza)."
                                      : trigger === "Mãe"
                                        ? "Uma área prateada digital para sua mãe raspar e revelar um presente especial (ex: Vale um jantar, Vale um abraço)."
                                        : "Uma área prateada digital para a pessoa raspar com o dedo na tela e revelar um prêmio especial (ex: Massagem, Café na cama)."}
                                  </p>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      )}

                      {/* Soneto */}
                      <div className={`rounded-2xl border transition-all ${enableSoneto ? 'border-indigo-400 bg-indigo-50/50' : 'border-slate-200 bg-white/50 hover:border-indigo-300'}`}>
                        <div className="flex items-center justify-between p-4 cursor-pointer gap-4" onClick={() => setEnableSoneto(!enableSoneto)}>
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-xl shrink-0 ${enableSoneto ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-500'}`}>
                              <Feather className="h-5 w-5" />
                            </div>
                            <span className="font-bold text-slate-700 leading-tight">
                              {trigger === "Amizade" ? "Poema da Amizade" : trigger === "Mãe" ? "Homenagem Poética" : "Soneto Personalizado"}
                            </span>
                          </div>
                          <div className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${enableSoneto ? 'bg-indigo-500' : 'bg-slate-200'}`}>
                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm ${enableSoneto ? 'translate-x-6' : 'translate-x-1'}`} />
                          </div>
                        </div>
                        <AnimatePresence>
                          {enableSoneto && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="px-4 pb-4 pt-2 border-t border-indigo-100/50">
                                <p className="text-sm font-medium text-slate-500">
                                  {trigger === "Amizade"
                                    ? "A inteligência artificial criará um poema único celebrando a amizade de vocês, inspirado na história que você contou."
                                    : trigger === "Mãe"
                                      ? "A inteligência artificial criará um poema emocionante em homenagem à sua mãe, inspirado na história de vocês."
                                      : "A inteligência artificial criará um soneto (poema de 14 versos) romântico e único, inspirado na história que você contou acima."}
                                </p>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      {/* Pote de Motivos */}
                      <div className={`rounded-2xl border transition-all ${enableMotivos ? 'border-indigo-400 bg-indigo-50/50' : 'border-slate-200 bg-white/50 hover:border-indigo-300'}`}>
                        <div className="flex items-center justify-between p-4 cursor-pointer gap-4" onClick={() => setEnableMotivos(!enableMotivos)}>
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-xl shrink-0 ${enableMotivos ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-500'}`}>
                              <Gift className="h-5 w-5" />
                            </div>
                            <span className="font-bold text-slate-700 leading-tight">
                              {trigger === "Amizade" ? "Pote de Memórias" : trigger === "Mãe" ? "Pote de Gratidão" : "Pote de Motivos"}
                            </span>
                          </div>
                          <div className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${enableMotivos ? 'bg-indigo-500' : 'bg-slate-200'}`}>
                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm ${enableMotivos ? 'translate-x-6' : 'translate-x-1'}`} />
                          </div>
                        </div>
                        <AnimatePresence>
                          {enableMotivos && (
                            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                              <div className="px-4 pb-4 pt-2 border-t border-indigo-100/50">
                                <p className="text-sm font-medium text-slate-500 mb-4">
                                  {trigger === "Amizade"
                                    ? "Um jarro digital com papéis. Escreva memórias or motivos pelos quais essa amizade é importante. Ela poderá 'retirar' e ler cada um."
                                    : trigger === "Mãe"
                                      ? "Um jarro digital com papéis. Escreva motivos pelos quais você é grato(a) à sua mãe. Ela poderá 'retirar' e ler cada um."
                                      : "Um jarro digital com papéis. Escreva os motivos pelos quais você ama essa pessoa. Ela poderá 'retirar' e ler cada um deles de forma interativa."}
                                </p>
                                
                                <div className="space-y-3">
                                  {motivos.map((motivo, idx) => (
                                    <div key={idx} className="flex gap-2">
                                      <input
                                        type="text"
                                        value={motivo}
                                        onChange={(e) => {
                                          const newMotivos = [...motivos];
                                          newMotivos[idx] = e.target.value;
                                          setMotivos(newMotivos);
                                        }}
                                        placeholder={`Motivo ${idx + 1}...`}
                                        className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm outline-none focus:border-indigo-400"
                                      />
                                      {motivos.length > 1 && (
                                        <button 
                                          type="button"
                                          onClick={() => setMotivos(motivos.filter((_, i) => i !== idx))}
                                          className="text-indigo-500 hover:text-indigo-600"
                                        >
                                          ×
                                        </button>
                                      )}
                                    </div>
                                  ))}
                                  {motivos.length < 7 && (
                                    <button
                                      type="button"
                                      onClick={() => setMotivos([...motivos, ""])}
                                      className="text-xs font-bold uppercase tracking-widest text-indigo-500 hover:text-indigo-600"
                                    >
                                      + Adicionar Motivo
                                    </button>
                                  )}
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      {/* Radar */}
                      {trigger !== "Mãe" && (
                        <div className={`rounded-2xl border transition-all ${enableRadar ? 'border-indigo-400 bg-indigo-50/50' : 'border-slate-200 bg-white/50 hover:border-indigo-300'}`}>
                          <div className="flex items-center justify-between p-4 cursor-pointer gap-4" onClick={() => setEnableRadar(!enableRadar)}>
                            <div className="flex items-center gap-3">
                              <div className={`p-2 rounded-xl shrink-0 ${enableRadar ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-500'}`}>
                                <MapPin className="h-5 w-5" />
                              </div>
                              <span className="font-bold text-slate-700 leading-tight">Radar do Destino</span>
                            </div>
                            <div className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${enableRadar ? 'bg-indigo-500' : 'bg-slate-200'}`}>
                              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm ${enableRadar ? 'translate-x-6' : 'translate-x-1'}`} />
                            </div>
                          </div>
                          <AnimatePresence>
                            {enableRadar && (
                              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                                <div className="px-4 pb-4 pt-2 border-t border-indigo-100/50">
                                  <p className="text-sm font-medium text-slate-500 mb-4">Um radar animado que, ao ser tocado, revela o local exato onde a história de vocês começou, junto com uma foto ou vídeo.</p>
                                  
                                  <div className="space-y-4 bg-white p-4 rounded-lg border border-slate-100">
                                    <div>
                                      <label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">Nome do Local</label>
                                      <input
                                        type="text"
                                        placeholder="Ex: Bar do Zé, Praia de Copacabana"
                                        value={radarLocation}
                                        onChange={(e) => setRadarLocation(e.target.value)}
                                        className="w-full rounded-xl border border-slate-200 bg-white/50 px-4 py-3 font-medium focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/20 outline-none transition-all"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">Foto ou Vídeo do Local</label>
                                      <input
                                        type="file"
                                        accept="image/*,video/*"
                                        onChange={handleRadarMediaUpload}
                                        className="w-full text-sm font-medium text-slate-500 file:mr-4 file:py-2.5 file:px-5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 transition-all cursor-pointer"
                                      />
                                    </div>
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      )}
                    </>
                  )}

                  {/* Constellation */}
                  {trigger !== "Mãe" && (
                    <div className={`rounded-2xl border transition-all ${createConstellation ? 'border-indigo-400 bg-indigo-50/50' : 'border-slate-200 bg-white/50 hover:border-indigo-300'}`}>
                      <div className="flex items-center justify-between p-4 cursor-pointer gap-4" onClick={() => setCreateConstellation(!createConstellation)}>
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-xl shrink-0 ${createConstellation ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-500'}`}>
                            <Star className="h-5 w-5" />
                          </div>
                          <span className="font-bold text-slate-700 leading-tight">Conexão Astral</span>
                        </div>
                        <div className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${createConstellation ? 'bg-indigo-500' : 'bg-slate-200'}`}>
                          <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm ${createConstellation ? 'translate-x-6' : 'translate-x-1'}`} />
                        </div>
                      </div>
                      <AnimatePresence>
                        {createConstellation && (
                          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                            <div className="px-4 pb-4 pt-2 border-t border-indigo-100/50">
                              <p className="text-sm font-medium text-slate-500 mb-4">Um céu estrelado animado com um texto poético gerado por IA sobre a união dos signos de vocês.</p>
                              
                              <div className="grid grid-cols-2 gap-4 bg-white p-4 rounded-xl border border-slate-100">
                                <div>
                                  <label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">Signo 1</label>
                                  <select
                                    value={signo1}
                                    onChange={(e) => setSigno1(e.target.value)}
                                    className="w-full rounded-xl border border-slate-200 bg-white/50 px-4 py-3 font-medium focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/20 outline-none transition-all"
                                  >
                                    {zodiacSigns.map((s) => (
                                      <option key={s} value={s}>{s}</option>
                                    ))}
                                  </select>
                                </div>
                                <div>
                                  <label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">Signo 2</label>
                                  <select
                                    value={signo2}
                                    onChange={(e) => setSigno2(e.target.value)}
                                    className="w-full rounded-xl border border-slate-200 bg-white/50 px-4 py-3 font-medium focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/20 outline-none transition-all"
                                  >
                                    {zodiacSigns.map((s) => (
                                      <option key={s} value={s}>{s}</option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}
                </div>
              </div>

              {/* Photos */}
              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">Fotos e Vídeos (1 a 8 itens)</label>
                <div className="flex flex-wrap gap-4">
                  {photos.map((item, i) => (
                    <div key={i} className="relative h-28 w-28 overflow-hidden rounded-2xl border-2 border-slate-100 shadow-sm group">
                      {item.type === "video" ? (
                        <video src={item.url} className="h-full w-full object-cover" />
                      ) : (
                        <img src={item.url} alt="Pré-visualização" className="h-full w-full object-cover" />
                      )}
                      <button 
                        type="button"
                        onClick={() => setPhotos(photos.filter((_, idx) => idx !== i))}
                        className="absolute top-1 right-1 h-6 w-6 rounded-full bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  {photos.length < 8 && (
                    <button
                      type="button"
                      disabled={isCompressing}
                      onClick={() => fileInputRef.current?.click()}
                      className={`flex h-28 w-28 flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-all ${isCompressing ? 'border-slate-100 bg-slate-50 text-slate-300 cursor-not-allowed' : 'border-slate-200 bg-white/50 text-slate-400 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-500'}`}
                    >
                      {isCompressing ? (
                        <>
                          <RefreshCw className="mb-2 h-7 w-7 animate-spin" />
                          <span className="text-[10px] font-bold uppercase tracking-wider">Otimizando...</span>
                        </>
                      ) : (
                        <>
                          <Camera className="mb-2 h-7 w-7" />
                          <span className="text-[11px] font-bold uppercase tracking-wider">Adicionar</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handlePhotoUpload}
                  multiple
                  accept="image/*,video/*"
                  className="hidden"
                />
              </div>

              {/* Soundtrack */}
              <div className="space-y-5">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-600 shadow-sm border border-slate-200/50 romantic:bg-white/10 romantic:border-white/20 romantic:text-rose-200">
                    <Music className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-700 romantic:text-rose-100">Trilha Sonora <span className="text-rose-500">*</span></h3>
                    <p className="text-sm font-medium text-slate-500 romantic:text-rose-200/70">Adicione uma ou mais músicas</p>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => musicInputRef.current?.click()}
                    className="flex w-full items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-8 transition-all border-slate-200 bg-white/50 text-slate-400 hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-500"
                  >
                    <Upload className="h-6 w-6" />
                    <span className="font-bold uppercase tracking-wider">Enviar do Dispositivo</span>
                  </button>

                  {/* Recommended Songs Library */}
                  {(internalSongs.length > 0 || globalMusic.length > 0) && (
                    <div className="mt-8 space-y-4">
                      <div className="flex items-center gap-2 text-slate-500">
                        <Star className="h-4 w-4 text-indigo-500" />
                        <span className="text-xs font-bold uppercase tracking-widest">Músicas Recomendadas</span>
                      </div>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {[...internalSongs, ...globalMusic].map((song, idx) => (
                          <div
                            key={idx}
                            className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-3 transition-all hover:border-indigo-200 hover:shadow-md group"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                // Toggle preview for this song using the global audioRef
                                if (audioRef.current) {
                                  const absoluteUrl = song.url.startsWith('blob:') || song.url.startsWith('http') 
                                    ? song.url 
                                    : new URL(song.url, window.location.origin).href;
                                  
                                  if (audioRef.current.src === absoluteUrl && isPlaying) {
                                    audioRef.current.pause();
                                    setIsPlaying(false);
                                  } else {
                                    audioRef.current.src = absoluteUrl;
                                    audioRef.current.play().catch(e => console.error("Preview play error:", e));
                                    setIsPlaying(true);
                                  }
                                }
                              }}
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition-transform hover:scale-105 active:scale-95"
                            >
                              {isPlaying && audioRef.current?.src.includes(song.url) ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current" />}
                            </button>
                            
                            <div 
                              className="flex-1 min-w-0 pr-2 cursor-pointer"
                              onClick={() => {
                                if (selectedSongs.length >= 20) {
                                  showToast("Você atingiu o limite de músicas.", "info");
                                  return;
                                }
                                if (selectedSongs.some(s => s.url === song.url)) {
                                  showToast("Esta música já foi adicionada.", "info");
                                  return;
                                }
                                setSelectedSongs(prev => {
                                  const newSongs = [...prev, { ...song, artist: "Recomendada" }];
                                  // Set current index to the last added song
                                  setCurrentSongIndex(newSongs.length - 1);
                                  return newSongs;
                                });
                                setIsPlaying(true);
                                confetti({
                                  particleCount: 30,
                                  spread: 60,
                                  origin: { y: 0.8 }
                                });
                              }}
                            >
                              <p className="truncate text-xs font-bold text-slate-700 group-hover:text-indigo-600 transition-colors" title={song.title}>{song.title}</p>
                              <p className="text-[10px] text-slate-400">Clique para adicionar</p>
                            </div>

                            {isAdminView && song.id && !song.id.startsWith('def-') && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmModal({
                                    show: true,
                                    title: "Apagar Recomendada",
                                    message: `Deseja remover "${song.title}" da biblioteca permanentemente?`,
                                    onConfirm: async () => {
                                      try {
                                        await deleteDoc(doc(db, "global_music", song.id));
                                        fetchGlobalMusic();
                                        showToast("Removido!", "success");
                                      } catch (err) {
                                        showToast("Erro ao remover.", "error");
                                      }
                                      setConfirmModal(prev => ({ ...prev, show: false }));
                                    }
                                  });
                                }}
                                className="p-2 text-red-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                            <Plus className="h-4 w-4 text-slate-300 group-hover:text-indigo-500 transition-colors" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {selectedSongs.length > 0 && (
                  <div className="space-y-3">
                          {selectedSongs.map((song, idx) => (
                            <motion.div 
                              key={idx} 
                              initial={{ opacity: 0, y: 10, scale: 0.95 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              className="flex items-center justify-between rounded-2xl border-2 border-indigo-200 bg-indigo-50/50 p-4 shadow-sm backdrop-blur-sm"
                            >
                              <div className="flex items-center gap-4 min-w-0 flex-1">
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-500 text-white shadow-lg shadow-indigo-200 overflow-hidden">
                                  {song.art ? (
                                    <img src={song.art} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
                                  ) : (
                                    <Music className="h-6 w-6" />
                                  )}
                                </div>
                                <div className="min-w-0 flex-1 pr-2">
                                  <p className="truncate font-bold text-slate-800" title={song.title}>{song.title}</p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedSongs(selectedSongs.filter((_, i) => i !== idx));
                                }}
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm transition-all hover:bg-indigo-600 hover:text-white active:scale-95"
                              >
                                <Trash2 className="h-5 w-5" />
                              </button>
                            </motion.div>
                          ))}
                  </div>
                )}
              </div>

              {/* Submit */}
              <button
                disabled={loading || !isFormValid}
                type="button"
                onClick={() => setShowGenerationChoice(true)}
                className="flex w-full items-center justify-center gap-3 rounded-[2rem] bg-indigo-600 py-5 text-xl font-bold text-white shadow-2xl shadow-indigo-900/30 transition-all hover:scale-[1.02] hover:bg-indigo-700 active:scale-[0.98] disabled:opacity-50 disabled:hover:scale-100 disabled:cursor-not-allowed romantic:bg-rose-500 romantic:shadow-rose-900/50 romantic:hover:bg-rose-600"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-6 w-6 animate-spin" />
                    Criando sua surpresa...
                  </>
                ) : (
                  <>
                    Criar Surpresa
                  </>
                )}
              </button>

              <div className="flex flex-wrap justify-center gap-3 sm:gap-6 text-xs sm:text-sm font-bold text-stone-500 romantic:text-rose-200/70 pt-4">
                <div className="flex items-center gap-2">
                  <Brush className="h-4 w-4 text-rose-400" />
                  <span>100% Personalizado</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-rose-400" />
                  <span>Pronto na Hora</span>
                </div>
                <div className="flex items-center gap-2">
                  <Heart className="h-4 w-4 text-rose-400" />
                  <span>Emoção Garantida</span>
                </div>
              </div>
            </form>
          </motion.div>
        ) : (
          <motion.div
            key="preview"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className={`relative min-h-screen transition-colors duration-700 overflow-hidden ${isRomanticTheme ? 'bg-gradient-to-br from-rose-900 via-red-800 to-rose-900' : isFriendshipTheme ? 'bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900' : isMotherTheme ? 'bg-gradient-to-br from-rose-100 via-pink-200 to-rose-100' : ''}`}
            style={isRomanticTheme || isFriendshipTheme ? { color: "#ffffff" } : isMotherTheme ? { color: "#9f1239" } : { 
              backgroundColor: capsuleData?.tema_visual.cor_fundo_hex || "#ffffff",
              color: capsuleData?.tema_visual.cor_texto_hex || "#0f172a"
            }}
          >
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.4)_100%)] opacity-50 mix-blend-multiply"></div>
            {isRomanticTheme && <FloatingHearts />}
            {isFriendshipTheme && <FloatingStars />}
            {isMotherTheme && <FloatingFlowers />}

            {isDemoMode && (
              <div className="fixed inset-x-0 top-0 z-[70] bg-amber-500 py-2 text-center text-[10px] font-black uppercase tracking-[0.2em] text-white shadow-lg">
                Modo Demonstração • Expira em 10 minutos • Não salva arquivos
              </div>
            )}

            {isExternalView && !isCapsulePaid && (
              <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-md p-6 text-center">
                <motion.div 
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="max-w-sm rounded-[2.5rem] bg-white p-8 shadow-2xl"
                >
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
                    <Lock className="h-8 w-8" />
                  </div>
                  <h2 className="text-2xl font-bold text-slate-900">Envelope Bloqueado</h2>
                  <p className="mt-2 text-slate-500 text-sm">Este presente ainda não foi ativado pelo remetente. Por favor, aguarde a liberação.</p>
                  <button 
                    onClick={() => window.location.href = window.location.origin + window.location.pathname}
                    className="mt-6 w-full rounded-2xl bg-indigo-600 py-4 font-bold text-white hover:bg-indigo-700 transition-all"
                  >
                    Voltar ao Início
                  </button>
                </motion.div>
              </div>
            )}
            
            {/* Top Navigation */}
            <div 
              className="fixed inset-x-0 z-50 flex items-center justify-between p-4 sm:p-6 pointer-events-none transition-all duration-300"
              style={{ top: isDemoMode ? '28px' : '0' }}
            >
              <div className="flex gap-2 pointer-events-auto">
                <button
                  onClick={() => {
                    if (isExternalView) {
                      window.location.href = window.location.origin + window.location.pathname;
                    } else {
                      setStep("form");
                      setView(returnView);
                    }
                  }}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-black/20 text-white shadow-xl backdrop-blur-xl transition-all hover:bg-black/40 hover:scale-105 border border-white/20"
                  title="Voltar"
                >
                  {isExternalView ? <Plus className="h-5 w-5" /> : <ArrowLeft className="h-5 w-5" />}
                </button>

                {isOpened && (
                  <button
                    onClick={() => setIsOpened(false)}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-black/20 text-white shadow-xl backdrop-blur-xl transition-all hover:bg-black/40 hover:scale-105 border border-white/20"
                    title="Fechar Envelope"
                  >
                    <RefreshCw className="h-5 w-5" />
                  </button>
                )}
              </div>
              
              <div className="flex gap-2 pointer-events-auto">
                {shareUrl && (
                  <button
                    onClick={() => setShowShareModal(true)}
                    className="flex h-10 px-4 items-center gap-2 rounded-full bg-white/10 text-white shadow-xl backdrop-blur-xl transition-all hover:bg-white/20 hover:scale-105 border border-white/20 group"
                  >
                    <Share2 className="h-4 w-4 transition-transform group-hover:rotate-12" />
                    <span className="text-xs font-bold hidden sm:inline">Compartilhar</span>
                  </button>
                )}
              </div>
            </div>

            <AnimatePresence mode="wait">
              {!isOpened ? (
                <motion.div
                  key="envelope"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 1.2, opacity: 0, rotateY: 90 }}
                  transition={{ duration: 0.6, ease: "backOut" }}
                  className="flex min-h-screen flex-col items-center justify-center p-6"
                >
                  <div 
                    onClick={() => setIsOpened(true)}
                    className="group relative cursor-pointer"
                  >
                    <div className="absolute -inset-4 rounded-[2.5rem] bg-white/20 blur-2xl transition-all duration-500 group-hover:bg-white/40 group-hover:blur-3xl"></div>
                    <div className="relative flex h-72 w-80 flex-col items-center justify-center rounded-[2rem] bg-white/10 shadow-2xl transition-transform duration-500 group-hover:scale-105 border border-white/20 backdrop-blur-md">
                      <div className="absolute top-0 h-36 w-full rounded-t-[2rem] bg-white/5 shadow-inner"></div>
                      <div className="z-10 flex flex-col items-center">
                        {trigger === "Amizade" ? (
                          <Wand2 className="mb-6 h-16 w-16 animate-pulse drop-shadow-md text-amber-400" />
                        ) : (
                          <Gift className="mb-6 h-16 w-16 animate-bounce drop-shadow-md" style={{ color: 'inherit' }} />
                        )}
                        <p className="font-serif text-2xl font-bold drop-shadow-sm px-4 text-center break-words" style={{ color: 'inherit' }}>
                          Para {trigger === "Mãe" ? name1 : name2}
                        </p>
                        <p className="mt-2 text-sm font-medium uppercase tracking-widest opacity-80" style={{ color: 'inherit' }}>Toque para abrir</p>
                      </div>
                      <div className="absolute bottom-5 right-5">
                        {trigger === "Amizade" ? (
                          <Star className="h-6 w-6 drop-shadow-md text-amber-400" fill="currentColor" />
                        ) : (
                          <Heart className="h-6 w-6 drop-shadow-md" fill="currentColor" style={{ color: 'inherit' }} />
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="content"
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="relative pb-32"
                >
                  {/* Music Player */}
                  {selectedSongs.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      className="my-12 flex flex-col items-center"
                    >
                      <div className="relative mb-6 h-40 w-40 overflow-hidden rounded-full shadow-2xl shadow-black/20 border-4 border-white/10 bg-white/5 backdrop-blur-sm flex items-center justify-center">
                        <div className={`h-full w-full flex items-center justify-center transition-transform duration-1000 ${isPlaying ? 'animate-[spin_10s_linear_infinite]' : ''}`}>
                          {selectedSongs[currentSongIndex].art ? (
                            <img src={selectedSongs[currentSongIndex].art} alt="" className="h-full w-full object-cover opacity-80" referrerPolicy="no-referrer" />
                          ) : (
                            trigger === "Amizade" ? (
                              <Music className="h-20 w-20 text-amber-400/80" />
                            ) : (
                              <Heart className="h-20 w-20 text-rose-500/80" fill="currentColor" />
                            )
                          )}
                        </div>
                        <div className="absolute inset-0 flex items-center justify-center bg-black/10 transition-opacity hover:bg-black/20">
                          <button 
                            onClick={togglePlay}
                            className="flex h-14 w-14 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-md transition-transform hover:scale-110"
                          >
                            {isPlaying ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6 ml-1" />}
                          </button>
                        </div>
                      </div>
                      <h3 className="text-xl font-bold text-center max-w-[280px] break-words px-4">{selectedSongs[currentSongIndex].title}</h3>
                      <p className="text-sm opacity-80 text-center">Trilha Sonora Especial</p>
                    </motion.div>
                  )}

                  {/* Hero Section */}
                  <section className="flex flex-col items-center justify-center px-4 sm:px-6 text-center py-12 sm:py-20">
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.8 }}
                      className="w-full max-w-3xl"
                    >
                      {trigger === "Amizade" ? (
                        <Star className="mx-auto mb-6 h-10 w-10 sm:h-12 sm:w-12 text-amber-400 opacity-80" />
                      ) : (
                        <Heart className="mx-auto mb-6 h-10 w-10 sm:h-12 sm:w-12 opacity-80" fill="currentColor" />
                      )}
                      <h2 className="mb-4 font-serif text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight leading-tight drop-shadow-sm break-words px-4">
                        {capsuleData?.herói.titulo}
                      </h2>
                      <p className="mx-auto max-w-2xl text-base sm:text-lg md:text-xl font-medium opacity-90 leading-relaxed px-2 drop-shadow-sm">
                        {capsuleData?.herói.subtitulo}
                      </p>
                    </motion.div>
                  </section>

                  {/* Instagram Stories Style Gallery (Swipeable) */}
                  {photos.length > 0 && (
                    <section className="mx-auto max-w-md px-6 py-12">
                      <div className="relative aspect-[9/16] w-full overflow-hidden rounded-[2.5rem] bg-black shadow-2xl">
                        {/* Progress Bars */}
                        <div className="absolute top-4 left-4 right-4 z-20 flex gap-1">
                          {photos.map((_, i) => (
                            <div key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-white/30">
                              <div 
                                className="h-full bg-white transition-all duration-300"
                                style={{ width: i <= currentStoryIndex ? "100%" : "0%" }}
                              />
                            </div>
                          ))}
                        </div>

                        {/* Image/Video with Swipe */}
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={currentStoryIndex}
                            drag="x"
                            dragConstraints={{ left: 0, right: 0 }}
                            dragElastic={0.2}
                            onDragEnd={(e, { offset, velocity }) => {
                              const swipe = offset.x;
                              if (swipe < -50) {
                                nextStory();
                              } else if (swipe > 50) {
                                prevStory();
                              }
                            }}
                            initial={{ opacity: 0, x: 50 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -50 }}
                            className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing will-change-transform"
                          >
                            {photos[currentStoryIndex].type === "video" ? (
                              <video 
                                src={photos[currentStoryIndex].url} 
                                autoPlay 
                                loop 
                                muted 
                                playsInline 
                                className="h-full w-full object-cover pointer-events-none" 
                              />
                            ) : (
                              <img 
                                src={photos[currentStoryIndex].url} 
                                alt="Story" 
                                className="h-full w-full object-cover pointer-events-none"
                              />
                            )}
                            <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/60 pointer-events-none"></div>
                            <div className="absolute bottom-12 left-6 right-6 text-center pointer-events-none">
                              <p className="font-serif text-xl italic text-white drop-shadow-lg">
                                "{capsuleData?.legendas_fotos[currentStoryIndex]}"
                              </p>
                            </div>
                          </motion.div>
                        </AnimatePresence>

                        {/* Arrows for Desktop fallback */}
                        <button 
                          onClick={prevStory}
                          disabled={currentStoryIndex === 0}
                          className="absolute left-2 top-1/2 z-20 hidden -translate-y-1/2 rounded-full bg-black/20 p-2 text-white backdrop-blur-sm disabled:opacity-0 sm:block"
                        >
                          <ChevronLeft className="h-6 w-6" />
                        </button>
                        <button 
                          onClick={nextStory}
                          disabled={currentStoryIndex === photos.length - 1}
                          className="absolute right-2 top-1/2 z-20 hidden -translate-y-1/2 rounded-full bg-black/20 p-2 text-white backdrop-blur-sm disabled:opacity-0 sm:block"
                        >
                          <ChevronRight className="h-6 w-6" />
                        </button>
                      </div>
                      <p className="text-center text-xs text-stone-400 mt-4">Arraste para o lado para ver mais</p>
                    </section>
                  )}

                  {/* Pote de Motivos Preview */}
                  {enableMotivos && capsuleData?.motivos && (
                    <PoteDeMotivos motivos={capsuleData.motivos} trigger={trigger} />
                  )}

                  {/* Letter Section (Part 1) */}
                  <section className="mx-auto max-w-3xl px-4 sm:px-6 py-12">
                    <motion.div
                      initial={{ opacity: 0, y: 40 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      className={`relative rounded-[2rem] px-6 pb-6 pt-20 sm:px-10 sm:pb-10 sm:pt-24 md:px-14 md:pb-14 md:pt-28 shadow-2xl will-change-transform modal-gpu ${isRomanticTheme || isFriendshipTheme ? 'bg-white text-stone-800 border-white/20' : isMotherTheme ? 'bg-white/90 text-rose-900 border-rose-200' : 'backdrop-blur-md bg-white/20 border border-white/20'}`}
                    >
                      <div 
                        className="absolute -top-6 left-1/2 -translate-x-1/2 rounded-3xl px-6 py-3 text-xs sm:text-sm font-bold uppercase tracking-widest shadow-lg text-center max-w-[85%] w-fit break-words leading-tight"
                        style={isRomanticTheme ? {
                          backgroundColor: "#9f1239", // rose-800
                          color: "#ffffff"
                        } : isFriendshipTheme ? {
                          backgroundColor: "#1e3a8a", // blue-900
                          color: "#ffffff"
                        } : isMotherTheme ? {
                          backgroundColor: "#fb7185", // rose-400
                          color: "#ffffff"
                        } : { 
                          backgroundColor: capsuleData?.tema_visual.cor_texto_hex, 
                          color: capsuleData?.tema_visual.cor_fundo_hex 
                        }}
                      >
                        {capsuleData?.papel.titulo_envelope}
                      </div>
                      <div className={`space-y-6 font-serif text-base sm:text-lg md:text-xl leading-relaxed text-left break-words ${!(isRomanticTheme || isFriendshipTheme || isMotherTheme) ? 'drop-shadow-sm opacity-95' : ''}`}>
                        <p className="whitespace-pre-wrap">{capsuleData?.papel.paragrafo_1?.replace(/\\n/g, '\n')}</p>
                      </div>
                    </motion.div>
                  </section>

                  {/* Soneto */}
                  {capsuleData?.soneto && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={{ once: true }}
                      className="my-16 flex flex-col items-center text-center px-6"
                    >
                      <Feather className="mb-6 h-8 w-8 opacity-50" />
                      <div className="whitespace-pre-line font-serif text-lg sm:text-xl italic leading-relaxed opacity-90">
                        {capsuleData.soneto.replace(/\\n/g, '\n')}
                      </div>
                    </motion.div>
                  )}

                  {/* Romantic Roulette */}
                  {enableRoulette && (trigger === "Romance" || trigger === "Amizade" || trigger === "Mãe") && (
                    <Roulette trigger={trigger} objective={objective} templates={experienceTemplates} />
                  )}

                  {/* Scratch Off */}
                  {enableScratchOff && trigger !== "Pedido" && (
                    <Raspadinha trigger={trigger} templates={experienceTemplates} />
                  )}

                  {/* Radar do Destino */}
                  {enableRadar && (trigger === "Romance" || trigger === "Pedido" || trigger === "Amizade") && (
                    <RadarDestino location={radarLocation} media={radarMedia} mediaType={radarMediaType} trigger={trigger} />
                  )}

                  {/* Constellation */}
                  {createConstellation && capsuleData?.conexao_astral && (
                    <Constellation 
                      text={capsuleData.conexao_astral} 
                      signo1={signo1} 
                      signo2={signo2} 
                      trigger={trigger}
                    />
                  )}

                  {/* Countdown Banner (Moved to the end) */}
                  {startDate && capsuleData?.contador && trigger !== "Mãe" && !objective.includes("Aniversário") && (
                    <div className="mt-12">
                      <Countdown 
                        startDate={startDate} 
                        prefix={capsuleData.contador.prefixo} 
                        suffix={capsuleData.contador.sufixo} 
                      />
                    </div>
                  )}

                  {/* Letter Section (Part 2 - Encerramento) */}
                  <section className="mx-auto max-w-3xl px-4 sm:px-6 py-12">
                    <motion.div
                      initial={{ opacity: 0, y: 40 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      className={`relative rounded-[2rem] p-6 sm:p-10 md:p-14 shadow-2xl text-center modal-gpu ${isRomanticTheme || isFriendshipTheme ? 'bg-white text-stone-800 border-white/20' : isMotherTheme ? 'bg-white/90 text-rose-900 border-rose-200' : 'backdrop-blur-md bg-white/20 border border-white/20'}`}
                    >
                      <div className={`space-y-6 font-serif text-base sm:text-lg md:text-xl leading-relaxed break-words ${!(isRomanticTheme || isFriendshipTheme || isMotherTheme) ? 'drop-shadow-sm opacity-95' : ''}`}>
                        <p className="whitespace-pre-wrap">{capsuleData?.papel.paragrafo_2?.replace(/\\n/g, '\n')}</p>
                      </div>
                    </motion.div>
                  </section>

                  {/* Pedido Reveal */}
                  {trigger === "Pedido" && (
                    <PedidoReveal type={pedidoReveal} pedidoType={pedidoType} />
                  )}

                  {/* Paywall Footer */}
                  {!isExternalView && (isDemoMode || !isCapsulePaid) && (
                    <section className="mx-auto max-w-md px-6 py-16 pb-24">
                      <motion.button
                        initial={{ opacity: 0, y: 40 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, margin: "-50px" }}
                        onClick={() => {
                          if (!user) {
                            showToast("Por favor, faça login para ativar.", "info");
                            setShowLoginPrompt(true);
                          } else {
                            if (isDemoMode) {
                              generateCapsule('final');
                            } else {
                              setShowCheckout(true);
                            }
                          }
                        }}
                        className="flex w-full items-center justify-center gap-3 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 py-5 text-lg font-bold text-white shadow-2xl transition-all hover:scale-105 active:scale-95 border border-white/20 backdrop-blur-md"
                      >
                        <Wand2 className="h-6 w-6" />
                        Ativar Link Vitalício
                      </motion.button>
                    </section>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showCheckout && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/80 p-4 sm:p-6 backdrop-blur-md"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 20, opacity: 0 }}
              className="w-full max-w-xl max-h-[95vh] overflow-y-auto rounded-[2rem] sm:rounded-[3rem] bg-white shadow-2xl flex flex-col"
            >
              <div className="relative bg-gradient-to-br from-indigo-900 via-indigo-800 to-purple-900 p-6 sm:p-10 text-center text-white shrink-0">
                <button 
                  onClick={() => setShowCheckout(false)}
                  className="absolute right-4 top-4 sm:right-8 sm:top-8 rounded-full bg-white/10 p-2 hover:bg-white/20 transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
                <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-md shadow-xl border border-white/20">
                  <KeyRound className="h-8 w-8 text-indigo-200" />
                </div>
                <h2 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight uppercase italic">Escolha seu Plano</h2>
                <p className="mt-3 text-indigo-100/70 text-sm sm:text-lg font-medium max-w-[320px] mx-auto">Sua cápsula profissional será entregue após a ativação.</p>
              </div>

              <div className="p-5 sm:p-10 space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:gap-4">
                  {isAdminView ? (
                    <button
                      onClick={async () => {
                        if (!pendingCapsuleId) return;
                        setLoading(true);
                        try {
                          await setDoc(doc(db, "capsules", pendingCapsuleId), {
                            isPaid: true,
                            plan: 'admin_pass',
                            expiresAt: null
                          }, { merge: true });
                          
                          setShowCheckout(false);
                          setIsCapsulePaid(true);
                          showToast(`Passe Admin ativado com sucesso!`, "success");
                          confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
                        } catch (e) {
                          console.error(e);
                        } finally {
                          setLoading(false);
                        }
                      }}
                      className="group relative flex items-center gap-4 rounded-3xl border-2 border-indigo-500 bg-indigo-600 p-5 sm:p-6 transition-all text-left shadow-xl shadow-indigo-100"
                    >
                      <div className="shrink-0 rounded-2xl bg-white/20 p-4 text-white">
                        <Lock className="h-6 w-6" />
                      </div>
                      <div className="flex-1">
                        <p className="font-bold text-white text-lg sm:text-xl">Passe Admin Gratuito</p>
                        <p className="text-xs text-indigo-200 uppercase font-black tracking-widest">Acesso Vitalício</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xl sm:text-2xl font-black text-white">GRÁTIS</p>
                      </div>
                    </button>
                  ) : (
                    <>
                      {user?.email === "ezequielf566@gmail.com" && (
                        <button
                          onClick={() => handleCheckout('test', 0.50, 'Teste Real')}
                          className="group relative flex items-center gap-4 rounded-3xl border-2 border-dashed border-red-200 bg-red-50 p-4 sm:p-5 transition-all text-left hover:border-red-400"
                        >
                          <div className="shrink-0 rounded-2xl p-3 bg-red-100 text-red-700 shadow-sm">
                            <RefreshCw className="h-5 w-5" />
                          </div>
                          <div className="flex-1 min-w-0 pr-2">
                            <p className="font-bold text-slate-900 text-base">Plano de Teste Admin</p>
                            <p className="text-[10px] text-red-500 font-bold uppercase tracking-tight">Custo Real: R$ 0,50</p>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-black text-slate-900 leading-none">R$ 0,50</p>
                          </div>
                        </button>
                      )}
                      {[
                        { id: 'weekly', title: '7 Dias', priceFormatted: 'R$ 19,90', price: 19.90, desc: 'Ideal para uma surpresa rápida', icon: <Clock className="h-5 w-5" />, color: 'bg-blue-100 text-blue-700' },
                        { id: 'monthly', title: 'Mensal', priceFormatted: 'R$ 39,90', price: 39.90, desc: 'Mais tempo para revisitar', icon: <Calendar className="h-5 w-5" />, color: 'bg-purple-100 text-purple-700' },
                        { id: 'lifetime', title: 'Vitalício', priceFormatted: 'R$ 59,90', price: 59.90, desc: 'Eterno e com backup premium', icon: <Star className="h-5 w-5" />, color: 'bg-amber-100 text-amber-700', featured: true },
                      ].map((plan) => (
                        <button
                          key={plan.id}
                          onClick={() => handleCheckout(plan.id, plan.price, plan.title)}
                          className={`group relative flex items-center gap-4 rounded-3xl border-2 p-5 sm:p-6 transition-all text-left ${
                            plan.featured 
                            ? 'border-indigo-500 bg-indigo-50/50 shadow-md ring-1 ring-indigo-500/20' 
                            : 'border-slate-100 hover:border-indigo-300 hover:bg-indigo-50/30'
                          }`}
                        >
                          <div className={`shrink-0 rounded-2xl p-4 ${plan.color} shadow-sm group-hover:scale-110 transition-transform`}>
                            {plan.icon}
                          </div>
                          <div className="flex-1 min-w-0 pr-2">
                            <div className="flex items-center gap-2 mb-0.5">
                              <p className="font-bold text-slate-900 text-lg sm:text-xl">{plan.title}</p>
                              {plan.featured && (
                                <span className="bg-indigo-600 text-[9px] font-black uppercase tracking-wider text-white px-2 py-0.5 rounded-full">Melhor Valor</span>
                              )}
                            </div>
                            <p className="text-sm text-slate-500 truncate">{plan.desc}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-xl sm:text-2xl font-black text-slate-900 whitespace-nowrap">{plan.priceFormatted}</p>
                            <p className="text-[10px] uppercase font-bold text-indigo-500 tracking-tighter opacity-0 group-hover:opacity-100 transition-opacity">Contratar</p>
                          </div>
                        </button>
                      ))}
                    </>
                  )}
                </div>

                <div className="pt-6 flex flex-col items-center">
                  <p className="text-center text-[12px] sm:text-sm text-slate-400 max-w-[300px] mb-6 font-medium">
                    Pagamento 100% seguro via Mercado Pago. Sua cápsula será ativada instantaneamente.
                  </p>
                  <button 
                    onClick={() => setShowCheckout(false)}
                    className="text-sm sm:text-base font-black text-slate-500 hover:text-indigo-600 transition-colors py-2 uppercase tracking-widest italic"
                  >
                    Decidir depois
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDemoNag && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-900/90 p-4 backdrop-blur-md"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, y: 20, opacity: 0 }}
              className="w-full max-w-md rounded-[2.5rem] bg-white p-8 text-center shadow-2xl"
            >
              <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-indigo-100">
                <Star className="h-10 w-10 text-indigo-600" />
              </div>
              <h3 className="text-2xl font-black text-slate-900">Que tal ver uma prévia?</h3>
              <p className="mt-4 text-slate-600 leading-relaxed">
                Vimos que você ainda não gerou uma demonstração. Recomendamos conferir o resultado da IA <span className="font-bold text-indigo-600">gratuitamente</span> antes de ativar o link definitivo.
              </p>
              
              <div className="mt-8 flex flex-col gap-3">
                <button 
                  onClick={() => {
                    setShowDemoNag(false);
                    generateCapsule('demo');
                  }}
                  className="w-full rounded-2xl bg-indigo-600 py-4 font-black text-white hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition-all active:scale-95"
                >
                  GERAR DEMONSTRAÇÃO GRÁTIS
                </button>
                <button 
                  onClick={() => {
                    setShowDemoNag(false);
                    if (selectedPlanInfo) {
                      // Final call - skip nag
                      setLoading(true);
                      (async () => {
                        try {
                          let currentCapsuleId = pendingCapsuleId;
                          if (!currentCapsuleId) {
                            currentCapsuleId = await generateCapsule('final');
                            if (!currentCapsuleId) return;
                          }
                          const response = await fetch("/api/create-preference", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              capsuleId: currentCapsuleId,
                              planId: selectedPlanInfo.id,
                              title: `Jessy - Plano ${selectedPlanInfo.title}`,
                              price: selectedPlanInfo.price,
                              userEmail: user?.email
                            })
                          });
                          if (!response.ok) {
                            const error = await response.json();
                            throw new Error(error.error || "Erro ao iniciar pagamento");
                          }
                          const { url } = await response.json();
                          window.location.href = url;
                        } catch (e: any) {
                          showToast(e.message || "Erro no pagamento", "error");
                        } finally {
                          setLoading(false);
                        }
                      })();
                    }
                  }}
                  className="w-full rounded-2xl border-2 border-slate-100 py-4 font-bold text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-all"
                >
                  Pular e ir para pagamento
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showGenerationChoice && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/80 p-4 sm:p-6 backdrop-blur-md"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, y: 20, opacity: 0 }}
              className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-[2.5rem] bg-white shadow-2xl"
            >
              <div className="relative bg-gradient-to-br from-indigo-600 to-purple-700 p-8 text-center text-white">
                <button 
                  onClick={() => setShowGenerationChoice(false)}
                  className="absolute right-4 top-4 rounded-full bg-white/20 p-2 hover:bg-white/30 transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
                  <Palette className="h-8 w-8" />
                </div>
                <h2 className="text-2xl font-bold">Como deseja gerar?</h2>
                <p className="mt-2 text-indigo-100 text-sm">Escolha entre uma prévia rápida ou a versão definitiva.</p>
              </div>

              <div className="p-8 space-y-4">
                <button 
                  onClick={() => {
                    setShowGenerationChoice(false);
                    generateCapsule('demo');
                  }}
                  className="flex w-full flex-col items-start gap-1 rounded-2xl border-2 border-slate-100 p-5 text-left transition-all hover:border-indigo-400 hover:bg-indigo-50 group"
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="font-bold text-slate-700 group-hover:text-indigo-600">Modo Demonstração</span>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold uppercase text-slate-500">Grátis</span>
                  </div>
                  <p className="text-xs text-slate-400">Gera uma prévia rápida com arquivos locais. Expira em 10 minutos e não possui link de compartilhamento.</p>
                </button>

                <button 
                  onClick={() => {
                    setShowGenerationChoice(false);
                    if (user) {
                      setShowCheckout(true);
                    } else {
                      showToast("Por favor, faça login para continuar.", "info");
                      setShowLoginPrompt(true);
                    }
                  }}
                  className="flex w-full flex-col items-start gap-1 rounded-2xl border-2 border-indigo-500 bg-indigo-600 p-5 text-left transition-all hover:bg-indigo-700 shadow-lg shadow-indigo-100 group"
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="font-bold text-white">Modo Definitivo</span>
                    <span className="rounded-full bg-white/20 px-3 py-1 text-[10px] font-bold uppercase text-white">Permanente</span>
                  </div>
                  <p className="text-xs text-indigo-100">Salva tudo no banco de dados, gera link vitalício e QR Code para compartilhar.</p>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showShareModal && shareUrl && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/80 p-4 sm:p-6 backdrop-blur-md"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, y: 20, opacity: 0 }}
              className="w-full max-w-md max-h-[95vh] overflow-y-auto rounded-[2.5rem] bg-white shadow-2xl"
            >
              <div className="relative bg-gradient-to-br from-indigo-600 to-purple-700 p-8 text-center text-white">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
                  <Gift className="h-8 w-8" />
                </div>
                <h2 className="text-2xl font-bold">Seu Presente está Pronto!</h2>
                <p className="mt-2 text-indigo-100 text-sm">Compartilhe este momento especial com quem você ama.</p>
              </div>

              <div className="p-8">
                <div className="mb-8 flex flex-col items-center justify-center">
                  <div className="rounded-3xl bg-slate-50 p-6 shadow-inner border-2 border-slate-100 mb-4">
                    <QRCodeCanvas 
                      id="share-qr"
                      value={shareUrl} 
                      size={200}
                      level="H"
                      includeMargin={true}
                    />
                  </div>
                  <p className="text-xs font-medium text-slate-400 uppercase tracking-widest">Escaneie para abrir</p>
                </div>

                <div className="space-y-3">
                  <button 
                    onClick={() => {
                      const canvas = document.getElementById("share-qr") as HTMLCanvasElement;
                      if (canvas) {
                        // Create a professional "Gift Card" canvas
                        const cardWidth = 800;
                        const cardHeight = 1100;
                        const finalCanvas = document.createElement("canvas");
                        finalCanvas.width = cardWidth;
                        finalCanvas.height = cardHeight;
                        const ctx = finalCanvas.getContext("2d");
                        
                        if (ctx) {
                          // 1. Background (Deep Premium Gradient)
                          const grad = ctx.createLinearGradient(0, 0, 0, cardHeight);
                          grad.addColorStop(0, "#1e1b4b"); // Deep Indigo
                          grad.addColorStop(0.5, "#4338ca"); // Indigo 700
                          grad.addColorStop(1, "#7e22ce"); // Purple 700
                          ctx.fillStyle = grad;
                          ctx.fillRect(0, 0, cardWidth, cardHeight);

                          // 2. Artistic Background Elements (Abstract Glows)
                          const drawGlow = (x: number, y: number, r: number, color: string) => {
                            const g = ctx.createRadialGradient(x, y, 0, x, y, r);
                            g.addColorStop(0, color);
                            g.addColorStop(1, "transparent");
                            ctx.fillStyle = g;
                            ctx.fillRect(x - r, y - r, r * 2, r * 2);
                          };
                          drawGlow(cardWidth * 0.8, cardHeight * 0.1, 400, "rgba(99, 102, 241, 0.15)");
                          drawGlow(cardWidth * 0.2, cardHeight * 0.9, 300, "rgba(168, 85, 247, 0.1)");

                          // 3. Message (High-Impact 'ESCANEIE')
                          ctx.textAlign = "center";
                          ctx.textBaseline = "middle";
                          
                          // Modern Bold Typography
                          ctx.font = "900 100px 'Inter', sans-serif";
                          ctx.fillStyle = "#ffffff";
                          ctx.letterSpacing = "12px";
                          
                          // Text Shadow for depth
                          ctx.shadowColor = "rgba(0, 0, 0, 0.4)";
                          ctx.shadowBlur = 30;
                          ctx.shadowOffsetY = 10;
                          
                          ctx.fillText("ESCANEIE", cardWidth / 2, 200);
                          
                          // Reset shadows for other elements
                          ctx.shadowBlur = 0;
                          ctx.shadowOffsetY = 0;
                          ctx.letterSpacing = "0px";

                          // 4. QR Code Box (Premium White Glassmorphism feel)
                          const qrSize = 580;
                          const qrX = (cardWidth - qrSize) / 2;
                          const qrY = 380;
                          const radius = 100;
                          
                          // Box Shadow/Glow
                          ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
                          ctx.shadowBlur = 60;
                          
                          ctx.fillStyle = "#ffffff";
                          ctx.beginPath();
                          ctx.roundRect(qrX, qrY, qrSize, qrSize, radius);
                          ctx.fill();
                          ctx.shadowBlur = 0; // Reset

                          // 5. Decorative Premium Frame
                          ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
                          ctx.lineWidth = 2;
                          ctx.strokeRect(30, 30, cardWidth - 60, cardHeight - 60);
                          
                          // Inner frame with subtle glow
                          ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
                          ctx.lineWidth = 1;
                          ctx.strokeRect(50, 50, cardWidth - 100, cardHeight - 100);

                          // 6. Draw the QR Code
                          const qrMargin = 60;
                          ctx.drawImage(canvas, qrX + qrMargin, qrY + qrMargin, qrSize - qrMargin * 2, qrSize - qrMargin * 2);

                          // 7. Sparkle Effects (Tiny elegant stars)
                          const drawSparkle = (x: number, y: number, size: number) => {
                            ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
                            ctx.beginPath();
                            ctx.arc(x, y, size, 0, Math.PI * 2);
                            ctx.fill();
                            
                            // Cross lines for sparkle
                            ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
                            ctx.lineWidth = 1;
                            ctx.beginPath();
                            ctx.moveTo(x - size * 4, y); ctx.lineTo(x + size * 4, y);
                            ctx.moveTo(x, y - size * 4); ctx.lineTo(x, y + size * 4);
                            ctx.stroke();
                          };
                          
                          drawSparkle(cardWidth * 0.15, 220, 2);
                          drawSparkle(cardWidth * 0.85, 180, 3);
                          drawSparkle(cardWidth * 0.1, 950, 2);
                          drawSparkle(cardWidth * 0.9, 1000, 2.5);
                          drawSparkle(cardWidth * 0.5, 50, 1.5);

                          // 8. Download
                          const url = finalCanvas.toDataURL("image/png");
                          const link = document.createElement("a");
                          link.download = `presente-jessy-${Date.now()}.png`;
                          link.href = url;
                          link.click();
                          showToast("Cartão de Presente gerado com sucesso! 🎁", "success");
                        }
                      }
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-50 py-4 text-sm font-bold text-indigo-700 hover:bg-indigo-100 transition-all border border-indigo-100 group"
                  >
                    <Gift className="h-4 w-4 transition-transform group-hover:scale-110" />
                    Baixar Cartão Presente (QR)
                  </button>
                  
                  <button 
                    onClick={() => {
                      window.open(shareUrl, '_blank');
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-4 text-sm font-bold text-white hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
                  >
                    <Eye className="h-4 w-4" />
                    Abrir Cápsula Agora
                  </button>

                  <button 
                    onClick={() => setShowShareModal(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-100 py-4 text-sm font-bold text-slate-500 hover:bg-slate-200 transition-all"
                  >
                    Fechar
                  </button>
                </div>

                <p className="mt-6 text-center text-[10px] text-slate-400 leading-relaxed">
                  "Um presente digital que guarda memórias para sempre. <br/>Abra com carinho."
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showLoginPrompt && !user && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-6 backdrop-blur-sm modal-gpu"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, y: 20, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="relative w-full max-w-md overflow-hidden rounded-[2.5rem] bg-white p-8 shadow-2xl will-change-transform"
            >
              <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-indigo-50 opacity-50" />
              <div className="absolute -left-12 -bottom-12 h-40 w-40 rounded-full bg-rose-50 opacity-50" />
              
              <div className="relative text-center">
                <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-indigo-600 text-white shadow-xl shadow-indigo-200">
                  <Gift className="h-10 w-10 animate-bounce" />
                </div>
                
                <h2 className="text-3xl font-black tracking-tight text-slate-900 mb-2">Presente para você! 🎁</h2>
                <p className="text-slate-500 font-medium mb-8">
                  Crie sua conta agora e ganhe <span className="text-indigo-600 font-bold">2 demonstrações grátis</span> para testar seu envelope mágico!
                </p>

                <div className="space-y-3">
                  <button
                    onClick={async () => {
                      try {
                        await signInWithGoogle();
                        setShowLoginPrompt(false);
                      } catch (e) {
                        console.error(e);
                      }
                    }}
                    className="flex w-full items-center justify-center gap-3 rounded-2xl bg-indigo-600 px-6 py-4 font-bold text-white shadow-lg shadow-indigo-200 transition-all hover:bg-indigo-700 active:scale-95"
                  >
                    <LogIn className="h-5 w-5" /> Entrar com Google
                  </button>
                  
                  <button
                    onClick={() => setShowLoginPrompt(false)}
                    className="w-full px-6 py-3 text-sm font-bold text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    Agora não, quero apenas ver
                  </button>
                </div>
                
                <p className="mt-8 text-[10px] uppercase tracking-widest font-bold text-slate-300">
                  Jessy • Experiências Mágicas
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <input
        type="file"
        ref={musicInputRef}
        onChange={handleMusicUpload}
        accept="audio/*"
        multiple
        className="hidden"
      />
      <AnimatePresence>
        {showNewTemplateModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/60 p-6 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl border border-slate-100"
            >
              <h3 className="text-xl font-bold text-slate-900 mb-6">Novo Template de Experiência</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Categoria</label>
                  <select 
                    value={newTemplateData.category}
                    onChange={(e) => setNewTemplateData(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
                  >
                    <option value="">Selecione...</option>
                    {triggers.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Opções da Roleta (separadas por vírgula)</label>
                  <textarea 
                    value={newTemplateData.options}
                    onChange={(e) => setNewTemplateData(prev => ({ ...prev, options: e.target.value }))}
                    placeholder="Ex: Cinema, Jantar, Praia..."
                    className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all h-24 resize-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Prêmios da Raspadinha (separadas por vírgula)</label>
                  <textarea 
                    value={newTemplateData.prizes}
                    onChange={(e) => setNewTemplateData(prev => ({ ...prev, prizes: e.target.value }))}
                    placeholder="Ex: Vale Beijo, Vale Jantar..."
                    className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all h-24 resize-none"
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-8">
                <button 
                  onClick={() => setShowNewTemplateModal(false)}
                  className="flex-1 rounded-xl bg-slate-100 py-3 font-bold text-slate-600 hover:bg-slate-200 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  onClick={async () => {
                    const { category, options: oStr, prizes: pStr } = newTemplateData;
                    if (!category || !oStr || !pStr) {
                      showToast("Preencha todos os campos!", "error");
                      return;
                    }
                    
                    const options = oStr.split(",").map(s => s.trim()).filter(s => s !== "");
                    const prizes = pStr.split(",").map(s => s.trim()).filter(s => s !== "");
                    
                    try {
                      const templateId = category.toLowerCase();
                      await setDoc(doc(db, "experience_templates", templateId), {
                        category,
                        options,
                        prizes,
                        updatedAt: serverTimestamp()
                      });
                      showToast("Template salvo!", "success");
                      setShowNewTemplateModal(false);
                      setNewTemplateData({ category: '', options: '', prizes: '' });
                      // Refresh templates
                      const q = query(collection(db, "experience_templates"), orderBy("category"));
                      const querySnapshot = await getDocs(q);
                      setExperienceTemplates(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
                    } catch (e) {
                      console.error(e);
                      showToast("Erro ao salvar template.", "error");
                    }
                  }}
                  className="flex-1 rounded-xl bg-indigo-600 py-3 font-bold text-white hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition-all active:scale-95"
                >
                  Salvar
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {confirmModal.show && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/60 p-6 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm rounded-3xl bg-white p-8 shadow-2xl border border-slate-100"
            >
              <h3 className="text-xl font-bold text-slate-900 mb-2">{confirmModal.title}</h3>
              <p className="text-slate-500 mb-8">{confirmModal.message}</p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setConfirmModal(prev => ({ ...prev, show: false }))}
                  className="flex-1 rounded-xl bg-slate-100 py-3 font-bold text-slate-600 hover:bg-slate-200 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  onClick={confirmModal.onConfirm}
                  className="flex-1 rounded-xl bg-red-600 py-3 font-bold text-white hover:bg-red-700 shadow-lg shadow-red-100 transition-all active:scale-95"
                >
                  Confirmar
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast.show && (
          <motion.div 
            initial={{ y: 100, opacity: 0, x: "-50%" }}
            animate={{ y: 0, opacity: 1, x: "-50%" }}
            exit={{ y: 100, opacity: 0, x: "-50%" }}
            className={`fixed bottom-10 left-1/2 z-[300] flex items-center gap-3 rounded-full px-6 py-3 shadow-2xl backdrop-blur-md border ${
              toast.type === 'success' ? 'bg-green-600/90 border-green-400 text-white' :
              toast.type === 'error' ? 'bg-red-600/90 border-red-400 text-white' :
              'bg-slate-900/90 border-slate-700 text-white'
            }`}
          >
            <span className="text-sm font-bold">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
