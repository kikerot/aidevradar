"use client";

import { useState } from "react";
import { createOperator } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function UsersManager() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const result = await createOperator({ email, password });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setMessage(`Operador creado: ${result.email}`);
      setEmail("");
      setPassword("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="max-w-md space-y-4 rounded-lg border border-white/10 p-4">
      <div className="grid gap-2">
        <Label htmlFor="op-email">Email</Label>
        <Input
          id="op-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="bg-transparent"
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="op-pass">Contraseña inicial</Label>
        <Input
          id="op-pass"
          type="password"
          required
          minLength={10}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="bg-transparent"
        />
      </div>
      {error ? <p className="text-sm text-red-400">{error}</p> : null}
      {message ? <p className="text-sm text-signal">{message}</p> : null}
      <Button type="submit" disabled={loading}>
        {loading ? "Creando…" : "Crear operador"}
      </Button>
    </form>
  );
}
