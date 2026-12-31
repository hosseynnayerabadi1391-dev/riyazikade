import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import ChapterPage from './pages/ChapterPage';
import ConceptPage from './pages/ConceptPage';
import PracticePage from './pages/PracticePage';
import ExamPage from './pages/ExamPage';
import LabsPage from './pages/LabsPage';
import LabPage from './pages/LabPage';
import AIPage from './pages/AIPage';
import ProfilePage from './pages/ProfilePage';
import ProjectPage from './pages/ProjectPage';
import RoadmapPage from './pages/RoadmapPage';
import DailyPage from './pages/DailyPage';
import FormulasPage from './pages/FormulasPage';
import PresentPage from './pages/PresentPage';
import SolverPage from './pages/SolverPage';
import QuizGenPage from './pages/QuizGenPage';
import ArtPage from './pages/ArtPage';
import BoardPage from './pages/BoardPage';
import GamesPage from './pages/GamesPage';
import ExplorePage from './pages/ExplorePage';
import GalaxyPage from './pages/GalaxyPage';
import FunctionsPage from './pages/FunctionsPage';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/present" element={<PresentPage />} />
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/chapter/:id" element={<ChapterPage />} />
          <Route path="/concept/:id" element={<ConceptPage />} />
          <Route path="/practice/:id" element={<PracticePage />} />
          <Route path="/exam" element={<ExamPage />} />
          <Route path="/labs" element={<LabsPage />} />
          <Route path="/lab/:key" element={<LabPage />} />
          <Route path="/ai" element={<AIPage />} />
          <Route path="/solver" element={<SolverPage />} />
          <Route path="/quizgen" element={<QuizGenPage />} />
          <Route path="/art" element={<ArtPage />} />
          <Route path="/board" element={<BoardPage />} />
          <Route path="/games" element={<GamesPage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/galaxy" element={<GalaxyPage />} />
          <Route path="/functions" element={<FunctionsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/project" element={<ProjectPage />} />
          <Route path="/roadmap" element={<RoadmapPage />} />
          <Route path="/daily" element={<DailyPage />} />
          <Route path="/formulas" element={<FormulasPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
