"use client";
import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
	apiFetch,
	getApiErrorMessage,
} from "@/lib/api-client";
import { motion, AnimatePresence } from "framer-motion";
import { SendHorizonal, Bot, User } from "lucide-react";
import {
	useTypewriter,
	Cursor,
} from "react-simple-typewriter";
import { useUserId } from "@/hooks/useUserId";

interface ChatMessage {
	role: "user" | "agent";
	content: string;
}

const AGENT_API_URL =
	process.env.NEXT_PUBLIC_AGENT_API_URL ||
	"http://localhost:8100";
// Backend no longer requires API key; JWT is issued openly

const ChatComponent: React.FC = () => {
	const [messages, setMessages] = useState<ChatMessage[]>(
		[]
	);
	const [input, setInput] = useState("");
	const [loading, setLoading] = useState(false);
	const [token, setToken] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [isWarming, setIsWarming] = useState(true); // <-- NUEVO
	const messagesEndRef = useRef<HTMLDivElement>(null);
	const userId = useUserId();

	// Scroll al último mensaje
	useEffect(() => {
		messagesEndRef.current?.scrollIntoView({
			behavior: "smooth",
		});
	}, [messages, loading]);

	// Autenticación y warmup
	const fetchToken = async (): Promise<string | null> => {
		try {
			const res = await fetch(`${AGENT_API_URL}/token`, {
				method: "POST",
			});
			if (!res.ok) throw new Error("token");
			const data = await res.json();
			setToken(data.access_token);
			setIsWarming(false);
			return data.access_token;
		} catch {
			setError("No se pudo autenticar con el agente.");
			setIsWarming(false);
			return null;
		}
	};

	// Llama al backend apenas monta el componente (si falta API key, mostrará error y desactivará warmup)
	useEffect(() => {
		if (!token) {
			fetchToken();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	// Envío de mensaje
	const handleSend = async () => {
		if (!input.trim() || loading) return;
		setLoading(true);
		setError(null);
		const newUserMessage: ChatMessage = {
			role: "user",
			content: input,
		};
		const newMessages = [...messages, newUserMessage];
		setMessages(newMessages);
		const contexto = newMessages
			.map((m) =>
				m.role === "user"
					? `Estudiante: ${m.content}`
					: `Agente: ${m.content}`
			)
			.join("\n");
		let currentToken = token;
		if (!currentToken) {
			currentToken = await fetchToken();
			if (!currentToken) {
				setLoading(false);
				return;
			}
		}
		const consult = async (
			tk: string
		): Promise<boolean> => {
			try {
				const headers: Record<string, string> = {
					Authorization: `Bearer ${tk}`,
					"Content-Type": "application/json",
				};
				if (userId) headers["X-User-Id"] = String(userId);
				const res = await fetch(
					`${AGENT_API_URL}/consultar`,
					{
						method: "POST",
						headers,
						body: JSON.stringify({
							pregunta: input,
							contexto,
						}),
					}
				);
				if (res.status === 401) {
					const newTk = await fetchToken();
					if (newTk) {
						setToken(newTk);
						return await consult(newTk);
					}
				}
				if (!res.ok) throw new Error("consult");
				const data = await res.json();
				const agentMsg =
					typeof data === "string"
						? data
						: data?.respuesta || JSON.stringify(data);
				setMessages((prev) => [
					...prev,
					{ role: "agent", content: agentMsg },
				]);
				return true;
			} catch (err: any) {
				setError(
					getApiErrorMessage(err) ||
						"Error consultando al agente"
				);
				setMessages((prev) => [
					...prev,
					{
						role: "agent",
						content:
							"Ocurrió un error al consultar al agente.",
					},
				]);
				return false;
			}
		};
		await consult(currentToken);
		setInput("");
		setLoading(false);
	};

	const handleKeyDown = (
		e: React.KeyboardEvent<HTMLInputElement>
	) => {
		if (e.key === "Enter") handleSend();
	};

	return (
		<div className="chat-shell">
			<header className="chat-header">
				<Bot
					size={22}
					className="text-purple-500"
				/>
				<h2 className="chat-title">
					UFPS Tutor
					<span className="opacity-60 ml-2 text-purple-400 text-xs">
						asistente virtual
					</span>
				</h2>
			</header>
			<div className="chat-stream">
				{/* Mensaje de "Calentando" */}
				{isWarming && (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}>
						<p className="mt-10 text-red-400 text-base text-center animate-pulse">
							<span className="font-semibold">
								⏳ Iniciando agente... (puede tardar unos
								segundos si está en modo gratuito)
							</span>
						</p>
					</motion.div>
				)}
				{/* Mensaje de bienvenida */}
				{!isWarming && messages.length === 0 && (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}>
						<p className="chat-welcome">
							<Bot
								className="inline mr-2 mb-1 text-purple-500"
								size={24}
							/>
							<span className="font-medium text-purple-700">
								¡Hola! Soy UFPS Tutor, tu asistente
								académico.
							</span>
							<br />
							<span className="text-purple-500">
								¿En qué puedo ayudarte hoy?
							</span>
						</p>
					</motion.div>
				)}
				{/* Mensajes normales */}
				<AnimatePresence>
					{messages.map((msg, i) => (
						<motion.div
							key={i}
							initial={{ opacity: 0, y: 10 }}
							animate={{ opacity: 1, y: 0 }}
							exit={{ opacity: 0, y: 10 }}
							transition={{
								type: "spring",
								stiffness: 300,
								damping: 25,
							}}
							className={`w-full flex ${
								msg.role === "user"
									? "justify-end"
									: "justify-start"
							}`}>
							<div
								className={`max-w-2xl w-full flex ${
									msg.role === "user"
										? "justify-end"
										: "justify-start"
								}`}>
								<div
									className={
										msg.role === "user"
											? "chat-bubble-user ml-auto"
											: "chat-bubble-agent mr-auto"
									}>
									{msg.role === "agent" ? (
										<Typewriter text={msg.content} />
									) : (
										msg.content
									)}
								</div>
							</div>
						</motion.div>
					))}
				</AnimatePresence>
				{/* Indicador pensando */}
				{loading && (
					<div className="flex justify-start w-full">
						<div className="max-w-2xl chat-thinking">
							Pensando...
						</div>
					</div>
				)}
				<div ref={messagesEndRef} />
			</div>
			{/* Input */}
			<form
				onSubmit={(e) => {
					e.preventDefault();
					handleSend();
				}}
				className="chat-input-bar">
				<textarea
					placeholder="Escribe tu pregunta o ejercicio..."
					value={input}
					onChange={(e) => setInput(e.target.value)}
					onKeyDown={handleKeyDown as any}
					disabled={loading || !token || isWarming}
					rows={1}
					className="chat-textbox"
				/>
				<Button
					type="submit"
					disabled={
						loading || !input.trim() || !token || isWarming
					}
					className="chat-send-btn">
					<SendHorizonal size={20} />
					Enviar
				</Button>
			</form>
			{/* Toast error */}
			<AnimatePresence>
				{error && (
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0, y: 20 }}
						className="bottom-24 absolute inset-x-0 flex justify-center">
						<div className="chat-error">{error}</div>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
};

/* ────────── Typewriter helper ────────── */
function Typewriter({ text }: { text: string }) {
	const safe =
		typeof text === "string" ? text : JSON.stringify(text);
	const [out] = useTypewriter({
		words: [safe],
		loop: 1,
		typeSpeed: 15,
		deleteSpeed: 100,
		delaySpeed: 10,
	});
	return (
		<span>
			{out} <Cursor />
		</span>
	);
}

export default ChatComponent;
