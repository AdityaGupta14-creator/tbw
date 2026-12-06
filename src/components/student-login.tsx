import { useState } from "react";
import { Button } from "@/components/ui/button";
import { GraduationCap, AlertCircle } from "lucide-react";
import { useStudentSession } from "@/lib/student-session";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

export function StudentLogin({ onLogin }: { onLogin: () => void }) {
  const [name, setName] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { allStudents, loginStudent } = useStudentSession();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!name || !rollNumber || !password) {
      setError("Please fill in all fields.");
      return;
    }

    const success = loginStudent(name, rollNumber);
    if (success) {
      onLogin();
    } else {
      setError("Student not found.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
      <div className="w-full max-w-md bg-card border shadow-lg rounded-xl overflow-hidden relative">
        <div className="p-8">
          <div className="flex justify-center mb-6">
            <div className="h-16 w-16 bg-brand/10 text-brand rounded-full flex items-center justify-center">
              <GraduationCap className="h-8 w-8" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-center mb-2">Student Portal</h2>
          <p className="text-muted-foreground text-center mb-8 text-sm">
            Sign in to access your academic dashboard
          </p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Full Name</label>
              <input 
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-md border border-input px-3 py-2 text-sm bg-background"
                placeholder="e.g. Aditya Gupta"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Roll Number</label>
              <input 
                type="text" 
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                className="w-full rounded-md border border-input px-3 py-2 text-sm bg-background"
                placeholder="e.g. 25108B0071"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Password</label>
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-md border border-input px-3 py-2 text-sm bg-background"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <div className="p-3 bg-red-50 text-red-600 rounded flex gap-2 items-center text-sm">
                <AlertCircle className="size-4 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            <Button type="submit" className="w-full bg-brand text-white mt-4">
              Sign In
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function StudentLoginDialog({ open, onOpenChange, onLogin }: { open: boolean; onOpenChange: (open: boolean) => void; onLogin: () => void }) {
  const [name, setName] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { allStudents, loginStudent } = useStudentSession();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!name || !rollNumber || !password) {
      setError("Please fill in all fields.");
      return;
    }

    const success = loginStudent(name, rollNumber);
    if (success) {
      onOpenChange(false);
      onLogin();
    } else {
      setError("Student not found.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex justify-center mb-4">
            <div className="h-16 w-16 bg-brand/10 text-brand rounded-full flex items-center justify-center">
              <GraduationCap className="h-8 w-8" />
            </div>
          </div>
          <DialogTitle className="text-center text-2xl">Student Portal</DialogTitle>
          <DialogDescription className="text-center">
            Sign in to access your academic dashboard
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleLogin} className="space-y-4 py-4">
          <div>
            <label className="block text-sm font-medium mb-1">Full Name</label>
            <input 
              type="text" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-md border border-input px-3 py-2 text-sm bg-background"
              placeholder="e.g. Aditya Gupta"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Roll Number</label>
            <input 
              type="text" 
              value={rollNumber}
              onChange={(e) => setRollNumber(e.target.value)}
              className="w-full rounded-md border border-input px-3 py-2 text-sm bg-background"
              placeholder="e.g. 25108B0071"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-md border border-input px-3 py-2 text-sm bg-background"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div className="p-3 bg-red-50 text-red-600 rounded flex gap-2 items-center text-sm">
              <AlertCircle className="size-4 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          <Button type="submit" className="w-full bg-brand text-white mt-4">
            Sign In
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
