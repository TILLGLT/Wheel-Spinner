import { useEffect, useRef } from "react";
import confetti from "canvas-confetti";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface WinnerModalProps {
  winner: string | null;
  onClose: () => void;
  onRemoveWinner: () => void;
  onSpinAgain: () => void;
  winnerTitle?: string;
}

export function WinnerModal({ winner, onClose, onRemoveWinner, onSpinAgain, winnerTitle }: WinnerModalProps) {
  const firedRef = useRef(false);

  useEffect(() => {
    if (winner && !firedRef.current) {
      firedRef.current = true;
      const end = Date.now() + 1500;
      const frame = () => {
        confetti({
          particleCount: 3,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors: ["#FF6B6B", "#FECA57", "#48DBFB", "#FF9FF3", "#54A0FF"],
        });
        confetti({
          particleCount: 3,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors: ["#FF6B6B", "#FECA57", "#48DBFB", "#FF9FF3", "#54A0FF"],
        });
        if (Date.now() < end) requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }
    if (!winner) firedRef.current = false;
  }, [winner]);

  return (
    <Dialog open={!!winner} onOpenChange={() => onClose()}>
      <DialogContent className="sm:max-w-md text-center" data-testid="winner-modal">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-center">{winnerTitle || "We have a winner!"}</DialogTitle>
        </DialogHeader>
        <div className="py-8">
          <div className="text-5xl font-extrabold bg-gradient-to-r from-violet-600 to-indigo-600 bg-clip-text text-transparent break-words px-4">
            {winner}
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Button
            onClick={() => { onSpinAgain(); onClose(); }}
            className="w-full"
            data-testid="button-spin-again"
          >
            Spin Again
          </Button>
          <Button
            variant="outline"
            onClick={() => { onRemoveWinner(); onClose(); }}
            className="w-full"
            data-testid="button-remove-winner"
          >
            Remove Winner &amp; Spin Again
          </Button>
          <Button
            variant="ghost"
            onClick={onClose}
            className="w-full"
            data-testid="button-close-winner"
          >
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
