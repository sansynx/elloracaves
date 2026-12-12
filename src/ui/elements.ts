import {
  BookOpen,
  Hand,
  MousePointerClick,
  VolumeX,
  Volume2,
  Plus,
  Minus,
  RotateCcw,
  Eye,
  EyeOff,
  Maximize,
  Orbit,
  X,
  Landmark,
  ScanEye,
  Library,
  ArrowRight,
  ZoomIn,
  Move,
  createIcons,
} from "lucide";
export function icons() {
  createIcons({
    icons: {
      BookOpen,
      Hand,
      MousePointerClick,
      VolumeX,
      Volume2,
      Plus,
      Minus,
      RotateCcw,
      Eye,
      EyeOff,
      Maximize,
      Orbit,
      X,
      Landmark,
      ScanEye,
      Library,
      ArrowRight,
      ZoomIn,
      Move,
    },
  });
}
export const el = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
