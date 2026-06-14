import { db, isFirebaseActive } from "./firebase";
import {
  doc,
  getDoc,
  setDoc,
  getDocs,
  collection,
  query,
  where,
  orderBy,
  deleteDoc,
} from "firebase/firestore";

// Helper: Generates random IDs for local storage entries
export function generateId() {
  return (
    Math.random().toString(36).substring(2, 15) +
    Math.random().toString(36).substring(2, 15)
  );
}

// Helper: Check if date string YYYY-MM-DD is yesterday
function isYesterday(dateStr) {
  if (!dateStr) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const checkDate = new Date(dateStr + "T00:00:00");
  const diffTime = today.getTime() - checkDate.getTime();
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
  return diffDays === 1;
}

// Helper: Check if date string YYYY-MM-DD is today
function isToday(dateStr) {
  if (!dateStr) return false;
  const todayStr = new Date().toISOString().split("T")[0];
  return dateStr === todayStr;
}

// 1. --- USER PROFILES STORE ---
export async function fetchUserProfile(userId, email, displayName) {
  const todayStr = new Date().toISOString().split("T")[0];

  if (isFirebaseActive && db) {
    try {
      const docRef = doc(db, "users", userId);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        return docSnap.data();
      } else {
        // Create new user profile on sign up
        const newProfile = {
          uid: userId,
          email,
          displayName: displayName || email.split("@")[0],
          createdAt: new Date().toISOString(),
          studyStreak: 1,
          lastStudyDate: todayStr,
        };
        await setDoc(docRef, newProfile);
        return newProfile;
      }
    } catch (error) {
      console.warn(
        "Firestore userProfile fetch offline fallback, fetching local profile.",
        error,
      );
    }
  }

  // Local Fallback
  const localKey = `study_user_profile_${userId}`;
  const stored = localStorage.getItem(localKey);
  if (stored) {
    return JSON.parse(stored);
  } else {
    const newProfile = {
      uid: userId,
      email,
      displayName: displayName || email.split("@")[0],
      createdAt: new Date().toISOString(),
      studyStreak: 1,
      lastStudyDate: todayStr,
    };
    localStorage.setItem(localKey, JSON.stringify(newProfile));
    return newProfile;
  }
}

// Updates study streak progress gracefully
export async function logStudyActivity(userId, profile) {
  const todayStr = new Date().toISOString().split("T")[0];
  let updatedStreak = profile.studyStreak;

  if (isToday(profile.lastStudyDate)) {
    // Already did work today, keep current streak
    return profile;
  } else if (isYesterday(profile.lastStudyDate)) {
    // Learned on consecutive day: Increment streak!
    updatedStreak += 1;
  } else {
    // Missed streak windows: Reset back to 1
    updatedStreak = 1;
  }

  const updatedProfile = {
    ...profile,
    studyStreak: updatedStreak,
    lastStudyDate: todayStr,
    updatedAt: new Date().toISOString(),
  };

  if (isFirebaseActive && db) {
    try {
      const docRef = doc(db, "users", userId);
      await setDoc(docRef, updatedProfile, { merge: true });
      return updatedProfile;
    } catch (error) {
      console.warn("Firestore profile update error, updating locally.", error);
    }
  }

  // Local update fallback
  localStorage.setItem(
    `study_user_profile_${userId}`,
    JSON.stringify(updatedProfile),
  );
  return updatedProfile;
}

// 2. --- NOTES MANAGEMENT LOGIC ---
export async function fetchNotes(userId) {
  if (isFirebaseActive && db) {
    try {
      const notesCol = collection(db, "notes");
      const q = query(
        notesCol,
        where("userId", "==", userId),
        // orderBy("createdAt", "desc"),
      );
      const snapshot = await getDocs(q);
      console.log("Current User:", userId);
console.log("Notes Found:", snapshot.size);
      const notes = [];
      snapshot.forEach((snapDoc) => {
        notes.push({ id: snapDoc.id, ...snapDoc.data() });
      });
      return notes;
    } catch (error) {
      console.warn(
        "Firestore notes fetch error, loading from local state.",
        error,
      );
    }
  }

  // Retrieve locally
  const stored = localStorage.getItem(`study_notes_${userId}`);
  return stored ? JSON.parse(stored) : [];
}

export async function saveNote(userId, title, content, summary) {
  const noteId = generateId();
  const note = {
    id: noteId,
    userId,
    title,
    content,
    summary: summary || "",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (isFirebaseActive && db) {
    try {
      await setDoc(doc(db, "notes", noteId), note);
      return note;
    } catch (error) {
      console.warn("Firestore note save failure, storing note locally.", error);
    }
  }

  // Local storage save
  const localKey = `study_notes_${userId}`;
  const notes = localStorage.getItem(localKey)
    ? JSON.parse(localStorage.getItem(localKey))
    : [];
  notes.unshift(note);
  localStorage.setItem(localKey, JSON.stringify(notes));
  return note;
}

export async function removeNote(userId, noteId) {
  if (isFirebaseActive && db) {
    try {
      await deleteDoc(doc(db, "notes", noteId));
      return;
    } catch (error) {
      console.warn(
        "Firestore note delete failed, removing note locally.",
        error,
      );
    }
  }

  // Local delete fallback
  const localKey = `study_notes_${userId}`;
  const notes = localStorage.getItem(localKey)
    ? JSON.parse(localStorage.getItem(localKey))
    : [];
  const filtered = notes.filter((n) => n.id !== noteId);
  localStorage.setItem(localKey, JSON.stringify(filtered));
}

// 3. --- QUIZZES MANAGEMENT LOGIC ---
export async function fetchQuizzes(userId) {
  if (isFirebaseActive && db) {
    try {
      const quizCol = collection(db, "quizzes");
      const q = query(
        quizCol,
        where("userId", "==", userId),
        // orderBy("createdAt", "desc"),
      );
      const snapshot = await getDocs(q);
      const quizzes = [];
      snapshot.forEach((snapDoc) => {
        quizzes.push({ id: snapDoc.id, ...snapDoc.data() });
      });
      return quizzes;
    } catch (error) {
      console.warn(
        "Firestore quizzes load error, fetching from local cache.",
        error,
      );
    }
  }

  const stored = localStorage.getItem(`study_quizzes_${userId}`);
  return stored ? JSON.parse(stored) : [];
}

export async function saveQuiz(userId, title, questions, noteId) {
  const quizId = generateId();
  const quiz = {
    id: quizId,
    userId,
    noteId: noteId || "",
    title,
    questions,
    createdAt: new Date().toISOString(),
  };

  if (isFirebaseActive && db) {
    try {
      await setDoc(doc(db, "quizzes", quizId), quiz);
      return quiz;
    } catch (error) {
      console.warn("Firestore quiz save error, saving locally.", error);
    }
  }

  // Local storage save
  const localKey = `study_quizzes_${userId}`;
  const quizzes = localStorage.getItem(localKey)
    ? JSON.parse(localStorage.getItem(localKey))
    : [];
  quizzes.unshift(quiz);
  localStorage.setItem(localKey, JSON.stringify(quizzes));
  return quiz;
}

// 4. --- QUIZ ATTEMPTS TRACKING LOGIC ---
export async function fetchQuizAttempts(userId) {
  if (isFirebaseActive && db) {
    try {
      const attemptCol = collection(db, "quizAttempts");
      const q = query(
        attemptCol,
        where("userId", "==", userId),
        // orderBy("createdAt", "desc"),
      );
      const snapshot = await getDocs(q);
      const attempts = [];
      snapshot.forEach((snapDoc) => {
        attempts.push({ id: snapDoc.id, ...snapDoc.data() });
      });
      return attempts;
    } catch (error) {
      console.warn(
        "Firestore attempts fetch error, loading local records.",
        error,
      );
    }
  }

  const stored = localStorage.getItem(`study_attempts_${userId}`);
  return stored ? JSON.parse(stored) : [];
}

export async function saveQuizAttempt(
  userId,
  quizId,
  quizTitle,
  score,
  totalQuestions,
  userAnswers,
) {
  const attemptId = generateId();
  const attempt = {
    id: attemptId,
    userId,
    quizId,
    quizTitle,
    score,
    totalQuestions,
    userAnswers,
    createdAt: new Date().toISOString(),
  };

  if (isFirebaseActive && db) {
    try {
      await setDoc(doc(db, "quizAttempts", attemptId), attempt);
      return attempt;
    } catch (error) {
      console.warn(
        "Firestore attempt save error, routing to local storage storage.",
        error,
      );
    }
  }

  // Local storage save
  const localKey = `study_attempts_${userId}`;
  const attempts = localStorage.getItem(localKey)
    ? JSON.parse(localStorage.getItem(localKey))
    : [];
  attempts.unshift(attempt);
  localStorage.setItem(localKey, JSON.stringify(attempts));
  return attempt;
}

export async function removeQuizAttempt(userId, attemptId) {
  if (isFirebaseActive && db) {
    try {
      await deleteDoc(doc(db, "quizAttempts", attemptId));
      return;
    } catch (error) {
      console.warn(
        "Firestore attempt delete failed, removing attempt locally.",
        error,
      );
    }
  }

  // Local delete fallback
  const localKey = `study_attempts_${userId}`;
  const attempts = localStorage.getItem(localKey)
    ? JSON.parse(localStorage.getItem(localKey))
    : [];
  const filtered = attempts.filter((att) => att.id !== attemptId);
  localStorage.setItem(localKey, JSON.stringify(filtered));
}
