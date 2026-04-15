
export enum Language {
  AUTO = 'Auto',
  VIETNAMESE = 'Vietnamese',
  KOREAN = 'Korean',
  JAPANESE = 'Japanese',
  ENGLISH = 'English',
  PORTUGUESE = 'Portuguese'
}

export enum GenerationMode {
  STANDARD = 'Standard',
  DEEP_DIVE = 'DeepDive'
}

export interface PodcastRole {
  id: string;
  name: string;
  roleType: 'Host' | 'Doctor' | 'Guest';
  voice: string;
  selected: boolean;
  gender: 'Nam' | 'Nữ';
}

export interface DialogueLine {
  speaker: string;
  text: string;
  roleType: 'Host' | 'Doctor' | 'Guest';
}

export interface PodcastState {
  originalText: string;
  outputLanguage: Language;
  generationMode: GenerationMode;
  roles: PodcastRole[];
  generatedScript: DialogueLine[];
  isGenerating: boolean;
  isGeneratingAudio: boolean;
  audioUrl: string | null;
  selectedModel: string;
}
