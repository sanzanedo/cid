import React, { useState, useEffect, useRef } from 'react';
import { GameState, Scenario, Option, PlayerStats, Episode } from './types';
import { generateScenario, playNarratorAudio } from './services/geminiService';
import MedievalCard from './components/MedievalCard';
import Button from './components/Button';

// --- DATA: 10 EPISODIOS DEL CID ---
const EPISODES: Episode[] = [
  { id: 1, title: "El Destierro", topic: "La salida de Vivar, el llanto del Cid y los malos agüeros de la corneja." },
  { id: 2, title: "Nadie abre en Burgos", topic: "El Cid llega a Burgos, nadie le da posada por miedo al Rey, excepto una niña de 9 años." },
  { id: 3, title: "Arena por Oro", topic: "El engaño a los prestamistas Raquel y Vidas con las arcas llenas de arena." },
  { id: 4, title: "Adiós en San Pedro", topic: "La despedida del Cid de su esposa Doña Jimena y sus hijas en el monasterio." },
  { id: 5, title: "La Batalla de Alcocer", topic: "La primera gran victoria militar del Cid usando estrategia y fuerza." },
  { id: 6, title: "El Conde de Barcelona", topic: "El Cid vence al Conde Berenguer y gana la espada Colada." },
  { id: 7, title: "Conquista de Valencia", topic: "Tras años de lucha, el Cid toma la ciudad de Valencia y manda llamar a su familia." },
  { id: 8, title: "El León Escapado", topic: "Un león escapa en la corte. El Cid lo domina con la mirada, los Infantes de Carrión se esconden cobardemente." },
  { id: 9, title: "La Afrenta de Corpes", topic: "Los Infantes de Carrión golpean y abandonan a las hijas del Cid en el robledal de Corpes." },
  { id: 10, title: "Cortes de Toledo", topic: "El juicio final ante el Rey, la devolución de las espadas Tizona y Colada, y los duelos." },
];

// Reliable Medieval Instrumental (Preambulum - Anonymous)
// Source: Archive.org (Public Domain / CC). Direct MP3 link for better browser compatibility.
const MUSIC_URL = "https://archive.org/download/medieval-music-collection/01%20-%20Preambulum.mp3";

// --- ICONS ---
const SpeakerIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 mr-2">
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.88.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z" />
  </svg>
);

const MusicNoteIcon = ({ playing }: { playing: boolean }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={`w-6 h-6 ${playing ? 'text-cid-gold animate-pulse' : 'text-gray-400'}`}>
    <path fillRule="evenodd" d="M19.952 1.651a.75.75 0 01.298.599V16.303a3 3 0 01-2.176 2.884l-1.32.377a2.553 2.553 0 11-1.403-4.909l2.311-.66a1.5 1.5 0 001.088-1.442V6.994l-9 2.572v9.737a3 3 0 01-2.176 2.884l-1.32.377a2.553 2.553 0 11-1.403-4.909l2.311-.66a1.5 1.5 0 001.088-1.442V9.017c0-.569.084-1.139.248-1.685L9.673 3.42A2.25 2.25 0 0111.84 1.742l8.112-2.318zM6 18a1.5 1.5 0 100 3 1.5 1.5 0 000-3zm12-1.5a1.5 1.5 0 100 3 1.5 1.5 0 000-3z" clipRule="evenodd" />
    {!playing && (
      <path d="M3 3l18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    )}
  </svg>
);

const UserGroupIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1 text-cid-gold" viewBox="0 0 20 20" fill="currentColor">
    <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
  </svg>
);

const ShieldIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1 text-cid-gold" viewBox="0 0 20 20" fill="currentColor">
    <path fillRule="evenodd" d="M10 1.944A11.954 11.954 0 012.166 5C2.056 5.649 2 6.319 2 7c0 5.225 3.34 9.67 8 11.317C14.66 16.67 18 12.225 18 7c0-.682-.057-1.35-.166-2.001A11.954 11.954 0 0110 1.944zM11 14a1 1 0 11-2 0 1 1 0 012 0zm0-7a1 1 0 10-2 0v3a1 1 0 102 0V7z" clipRule="evenodd" />
  </svg>
);

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [currentLevelIndex, setCurrentLevelIndex] = useState<number>(0);
  const [stats, setStats] = useState<PlayerStats>({ honor: 0, mesnada: 60 });
  const [loading, setLoading] = useState<boolean>(false);
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [selectedOption, setSelectedOption] = useState<Option | null>(null);
  const [showFeedback, setShowFeedback] = useState<boolean>(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  
  // Music State
  const [isMusicPlaying, setIsMusicPlaying] = useState<boolean>(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // Initialize audio volume to be a bit louder so it's audible
    if (audioRef.current) {
      audioRef.current.volume = 0.5; 
    }
  }, []);

  const toggleMusic = () => {
    if (audioRef.current) {
      if (isMusicPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.volume = 0.5; // Ensure volume is up
        const playPromise = audioRef.current.play();
        if (playPromise !== undefined) {
          playPromise.catch(e => {
            console.log("Audio autoplay blocked or source error:", e);
          });
        }
      }
      setIsMusicPlaying(!isMusicPlaying);
    }
  };

  const startGame = () => {
    setStats({ honor: 100, mesnada: 10 }); // Start small like El Cid leaving Vivar
    setCurrentLevelIndex(0);
    setGameState(GameState.PLAYING);
    
    // Start music on first interaction (Cabalgar button)
    if (audioRef.current) {
      audioRef.current.volume = 0.5;
      const playPromise = audioRef.current.play();
      if (playPromise !== undefined) {
        playPromise.then(() => {
          setIsMusicPlaying(true);
        }).catch(e => {
          console.error("Autoplay failed, user must toggle manually", e);
          setIsMusicPlaying(false);
        });
      }
    }

    loadScenario(0);
  };

  const loadScenario = async (index: number) => {
    if (index >= EPISODES.length) {
      setGameState(GameState.VICTORY);
      return;
    }
    setLoading(true);
    setScenario(null);
    setSelectedOption(null);
    setShowFeedback(false);

    try {
      const episode = EPISODES[index];
      const data = await generateScenario(episode.topic);
      setScenario(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleAudioPlay = async () => {
    if (!scenario || isPlayingAudio) return;
    setIsPlayingAudio(true);
    
    // Ducking: Lower background music while narrator speaks
    if (audioRef.current && isMusicPlaying) {
      // Animate volume down
      audioRef.current.volume = 0.1; 
    }

    // This now awaits the FULL playback duration (see geminiService)
    await playNarratorAudio(scenario.narrativeText);
    
    // Restore background music
    if (audioRef.current && isMusicPlaying) {
      audioRef.current.volume = 0.5;
    }
    setIsPlayingAudio(false);
  };

  const handleOptionSelect = (option: Option) => {
    if (showFeedback) return;
    setSelectedOption(option);
    setShowFeedback(true);
    
    // Game Logic: Update Stats
    setStats(prev => {
      let newHonor = prev.honor;
      let newMesnada = prev.mesnada;

      if (option.isCorrect) {
        newHonor += 50;
        newMesnada += 20; // Soldiers flock to a winner
      } else {
        newHonor = Math.max(0, newHonor - 20);
        newMesnada = Math.max(0, newMesnada - 5); // Soldiers desert
      }

      return { honor: newHonor, mesnada: newMesnada };
    });
  };

  const nextLevel = () => {
    const nextIdx = currentLevelIndex + 1;
    setCurrentLevelIndex(nextIdx);
    loadScenario(nextIdx);
  };

  // --- RENDERERS ---

  return (
    <div className="min-h-screen relative flex flex-col items-center max-w-4xl mx-auto">
      
      {/* Background Audio Element */}
      <audio 
        ref={audioRef} 
        src={MUSIC_URL} 
        loop 
        onError={(e) => console.error("Audio source error:", e.currentTarget.error)}
      />

      {/* Music Toggle (Always Visible) */}
      <div className="absolute top-4 right-4 z-50">
        <button 
          onClick={toggleMusic}
          className="bg-parchment-900 bg-opacity-80 p-2 rounded-full border border-cid-gold hover:bg-parchment-800 transition-colors shadow-lg"
          aria-label={isMusicPlaying ? "Silenciar música" : "Reproducir música"}
        >
          <MusicNoteIcon playing={isMusicPlaying} />
        </button>
      </div>

      {/* Main Content Area */}
      <div className="w-full min-h-screen py-6 px-2 md:px-4 flex flex-col items-center">

        {gameState === GameState.MENU && (
          <div className="flex-1 flex items-center justify-center w-full">
            <MedievalCard title="La Ruta del Cid">
              <div className="text-center space-y-6">
                <p className="italic text-lg">
                  "¡Dios, qué buen vasallo, si tuviese buen señor!"
                </p>
                <div className="bg-parchment-200 p-4 rounded-lg border border-parchment-300">
                  <p className="mb-2 font-bold text-cid-red">Tu Misión:</p>
                  <ul className="text-left list-disc list-inside text-sm space-y-1 text-parchment-900">
                    <li>Viaja a través de <strong>10 episodios</strong> históricos.</li>
                    <li>Escucha al juglar y toma decisiones.</li>
                    <li>Acumula <strong>Mesnada</strong> (soldados) y <strong>Honor</strong>.</li>
                  </ul>
                </div>
                <Button onClick={startGame} className="w-full text-xl mt-4">
                  Cabalgar (Iniciar)
                </Button>
              </div>
            </MedievalCard>
          </div>
        )}

        {gameState === GameState.VICTORY && (
          <div className="flex-1 flex items-center justify-center w-full">
            <MedievalCard title="¡Leyenda Castellana!">
              <div className="text-center space-y-6">
                <p className="text-lg">
                  Has completado el camino desde el destierro hasta la gloria suprema en Valencia y Toledo.
                </p>
                
                <div className="grid grid-cols-2 gap-4 py-4">
                  <div className="bg-parchment-200 p-4 rounded border border-cid-gold">
                    <div className="text-sm text-cid-red uppercase font-bold">Honor Final</div>
                    <div className="text-3xl font-serif">{stats.honor}</div>
                  </div>
                  <div className="bg-parchment-200 p-4 rounded border border-cid-gold">
                    <div className="text-sm text-cid-red uppercase font-bold">Mesnada</div>
                    <div className="text-3xl font-serif">{stats.mesnada}</div>
                  </div>
                </div>

                <Button onClick={() => setGameState(GameState.MENU)}>
                  Volver al Inicio
                </Button>
              </div>
            </MedievalCard>
          </div>
        )}

        {gameState === GameState.PLAYING && (
          <>
            {/* HUD: Progress Bar */}
            <div className="w-full mb-4 mt-8 md:mt-0">
              <div className="flex justify-between text-xs font-bold text-parchment-200 mb-1 uppercase tracking-wide">
                <span>Vivar</span>
                <span>Valencia</span>
                <span>Toledo</span>
              </div>
              <div className="h-3 bg-parchment-800 rounded-full overflow-hidden border border-parchment-300">
                <div 
                  className="h-full bg-cid-red transition-all duration-500 ease-out"
                  style={{ width: `${((currentLevelIndex + 1) / EPISODES.length) * 100}%` }}
                ></div>
              </div>
              <div className="text-center text-parchment-200 text-xs mt-1">
                Capítulo {currentLevelIndex + 1} de {EPISODES.length}
              </div>
            </div>

            {/* HUD: Stats */}
            <div className="w-full flex justify-center gap-4 mb-6">
              <div className="bg-parchment-900 border border-cid-gold px-4 py-2 rounded flex items-center text-parchment-100 font-serif min-w-[120px] justify-center shadow-lg">
                <ShieldIcon /> 
                <span className="ml-1">{stats.honor}</span>
              </div>
              <div className="bg-parchment-900 border border-cid-gold px-4 py-2 rounded flex items-center text-parchment-100 font-serif min-w-[120px] justify-center shadow-lg">
                <UserGroupIcon />
                <span className="ml-1">{stats.mesnada}</span>
              </div>
            </div>

            {loading && (
              <MedievalCard>
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-cid-red mx-auto mb-6"></div>
                  <p className="text-xl font-serif">El juglar afina su laúd...</p>
                </div>
              </MedievalCard>
            )}

            {!loading && scenario && (
              <MedievalCard title={scenario.title}>
                
                {/* Narrative Section */}
                <div className="mb-6 p-6 bg-parchment-200 rounded border border-parchment-300 relative shadow-inner">
                  <p className="italic text-lg md:text-xl leading-relaxed text-justify text-parchment-900">
                    "{scenario.narrativeText}"
                  </p>
                  <div className="flex justify-center mt-6">
                    <Button 
                      onClick={handleAudioPlay} 
                      disabled={isPlayingAudio}
                      variant="secondary"
                      className="flex items-center text-sm py-2"
                    >
                      <SpeakerIcon />
                      {isPlayingAudio ? 'Escuchando...' : 'Escuchar Narración'}
                    </Button>
                  </div>
                </div>

                {/* Interaction Section */}
                <div className="space-y-4 animate-fade-in-up">
                  <h3 className="font-bold text-xl text-cid-red mb-2 font-serif border-b border-parchment-300 pb-2">
                    {scenario.question}
                  </h3>
                  
                  <div className="space-y-3">
                    {scenario.options.map((option) => {
                      let btnVariant: 'primary' | 'secondary' | 'danger' = 'secondary';
                      
                      if (showFeedback) {
                        if (option.id === selectedOption?.id) {
                          btnVariant = option.isCorrect ? 'primary' : 'danger';
                        } else if (option.isCorrect) {
                          btnVariant = 'primary';
                        }
                      }

                      return (
                        <button
                          key={option.id}
                          onClick={() => handleOptionSelect(option)}
                          disabled={showFeedback}
                          className={`w-full text-left p-4 rounded border-2 transition-all duration-300 ${
                            btnVariant === 'primary' 
                              ? 'bg-green-700 text-white border-green-900 shadow-md transform scale-[1.01]' 
                              : btnVariant === 'danger'
                              ? 'bg-red-700 text-white border-red-900 opacity-80'
                              : 'bg-parchment-100 border-parchment-300 hover:bg-parchment-200 hover:border-cid-gold hover:shadow'
                          }`}
                        >
                          <div className="flex items-start">
                            <span className="font-serif font-bold mr-3 mt-1 bg-parchment-300 text-parchment-900 w-6 h-6 flex items-center justify-center rounded-full text-xs shrink-0">
                              {option.id}
                            </span>
                            <span className="font-sans text-lg">{option.text}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Feedback & Navigation */}
                {showFeedback && selectedOption && (
                  <div className="mt-8 pt-6 border-t-2 border-parchment-300 animate-fade-in">
                    <div className={`p-4 rounded-lg mb-6 border-l-4 ${selectedOption.isCorrect ? 'bg-green-100 border-green-600 text-green-900' : 'bg-red-100 border-red-600 text-red-900'}`}>
                      <p className="font-bold text-lg mb-1">{selectedOption.isCorrect ? '¡Sabia decisión!' : 'Has errado.'}</p>
                      <p className="italic">{selectedOption.feedback}</p>
                      <div className="mt-2 text-sm font-bold opacity-75">
                        {selectedOption.isCorrect ? '+50 Honor | +20 Mesnada' : '-20 Honor | -5 Mesnada'}
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <Button onClick={nextLevel} className="w-full md:w-auto animate-pulse">
                        {currentLevelIndex < EPISODES.length - 1 ? 'Continuar la Marcha' : 'Ver Destino Final'}
                      </Button>
                    </div>
                  </div>
                )}
              </MedievalCard>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default App;