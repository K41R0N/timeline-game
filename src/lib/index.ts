// Main components
export { Board } from './components/Board';
export { GameRound } from './components/GameRound';
export type { GameRoundProps, ParPerson } from './components/GameRound';
export { DailyRound } from './components/DailyRound';
export { DailyStyleRound } from './components/DailyStyleRound';
export { EasyRound } from './components/EasyRound';
export { MediumRound } from './components/MediumRound';
export { ChallengeRound } from './components/ChallengeRound';

// UI components
export { SearchBar } from './components/ui/SearchBar';
export { SearchInput } from './components/ui/SearchInput';
export { DetailPanel } from './components/ui/DetailPanel';
export { DifficultyChoice } from './components/ui/DifficultyChoice';
export { HowToPlay } from './components/ui/HowToPlay';
export { ScorePlates } from './components/ui/ScorePlates';
export { Portrait } from './components/ui/Portrait';
export { WinModal } from './components/ui/WinModal';
export { DailyHome } from './components/ui/DailyHome';
export { ArchiveList } from './components/ui/ArchiveList';
export { BandBadge } from './components/ui/BandBadge';
export { PlacementReveal } from './components/ui/PlacementReveal';
export { HintButton } from './components/ui/HintButton';
export { STYLE_NAME } from './components/ui/styles';
export { Countdown } from './components/ui/Countdown';

// Types
export * from './types/HistoricalFigure';

// Services
export { WikipediaService, lookupFailureMessage } from './services/WikipediaService';
export type { PersonLookupResult, PersonLookupFailure } from './services/WikipediaService';
export { TargetSelectionService } from './services/TargetSelectionService';
export { analytics, currentTime } from './services/analytics';

// Utilities
export * from './utils/ChainAnalyzer';
export * from './utils/GameLogic';
export * from './utils/overlap';
export * from './utils/style';
export * from './utils/board';
export * from './utils/par';
export * from './utils/difficulty';
export * from './utils/chainPuzzle';
export * from './utils/roundEvents';
export * from './utils/daily';
export * from './utils/dailyProgress';
export * from './utils/share';
export * from './utils/challenge';
export * from './utils/previewCard';

// Data
export { loadRoster } from './data/roster';
export type { RosterPerson } from './data/roster';
// Types only: the schedule itself is read on the server (src/lib/server/daily.ts), never through this barrel.
export type { DailyPuzzle, PuzzlePerson } from './data/dailySchedule';

// Hooks
export * from './hooks/useGameState';
export { useDailyProgress, updateDailyProgress } from './hooks/useDailyProgress';
