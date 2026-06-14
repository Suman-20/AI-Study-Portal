import { Database, CloudOff, Info } from "lucide-react";
import { isFirebaseActive } from "../lib/firebase";

export default function FirebaseBanner() {
  return (
    <div
      id="firebase-mode-banner"
      className={`border-b px-4 py-2 text-xs flex justify-between items-center transition-all ${
        isFirebaseActive
          ? "bg-emerald-50/70 border-emerald-100 text-emerald-800"
          : "bg-amber-50/70 border-amber-100 text-amber-800"
      }`}
    >
      <div className="flex items-center gap-2">
        {isFirebaseActive ? (
          <Database className="w-4 h-4 text-emerald-600 animate-pulse" />
        ) : (
          <CloudOff className="w-4 h-4 text-amber-600 animate-bounce" />
        )}
        <span>
          {isFirebaseActive ? (
            <>
              <strong>Cloud Mode Active:</strong> Encrypted school profile & progress synchronized live with Firestore.
            </>
          ) : (
            <>
              <strong>Local Isolation Mode:</strong> Running entirely client-side. Progress is persistent and stored in your browser.
            </>
          )}
        </span>
      </div>
      <div className="hidden sm:flex items-center gap-1.5 opacity-90">
        <Info className="w-3.5 h-3.5" />
        <span>Secure offline-first persistence</span>
      </div>
    </div>
  );
}
