import { create } from "zustand";
import type { Track } from "@/types/track";
import { openScreen } from "@/lib/screens";

/** Track a menu or picker is about (set right before opening it). */
export const usePendingTrack = create<{ track: Track | null }>(() => ({ track: null }));

/** Songs waiting for a download quality to be picked. */
export const usePendingDownloads = create<{ tracks: Track[] }>(() => ({ tracks: [] }));

interface Question {
  title: string;
  /** What it is about, such as a song's name */
  text: string;
  /** Label of the button that goes ahead */
  action: string;
  onConfirm: () => void;
}

/** Question on the confirm sheet. */
export const usePendingQuestion = create<{ question: Question | null }>(() => ({ question: null }));

/** Asks before something is removed. */
export function confirm(question: Question) {
  usePendingQuestion.setState({ question });
  openScreen("/confirm");
}
