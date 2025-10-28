"use client";
import React, {
	createContext,
	useCallback,
	useEffect,
	useRef,
	useState,
	ReactNode,
} from "react";
import { apiFetch } from "@/lib/api-client";

interface RealtimeNotification {
	id: number;
	titulo: string;
	leida: boolean;
	fecha_creacion: string;
	descripcion?: string;
	tipo?: string;
}

interface NotificationsContextType {
	notifications: RealtimeNotification[];
	unread: number;
	markAsRead: (id: number) => Promise<void>;
	markAllAsRead: () => Promise<void>;
	addNotification: (n: RealtimeNotification) => void; // exposed in case needed
}

export const NotificationsContext = createContext<
	NotificationsContextType | undefined
>(undefined);

// HTTP base for REST fallbacks (legacy var) and WS base separated for clarity.
const HTTP_API_BASE =
	process.env.NEXT_PUBLIC_API_BASE_URL ||
	process.env.NEXT_PUBLIC_API_URL ||
	"http://localhost:8000";
const WS_BASE =
	process.env.NEXT_PUBLIC_WS_BASE_URL || HTTP_API_BASE;
const WS_PATH =
	process.env.NEXT_PUBLIC_WS_NOTIFICATIONS_PATH ||
	"/ws/notifications";
const WS_TOKEN_PARAM =
	process.env.NEXT_PUBLIC_WS_TOKEN_PARAM || "token";

function buildWsBaseVariants(baseHttp: string): string[] {
	const variants: string[] = [];
	try {
		const base = new URL(baseHttp);
		const pathCandidates = [
			WS_PATH,
			"/notifications/ws",
			"/ws/notifications",
			"/notifications",
		];
		for (const p of pathCandidates) {
			const u = new URL(base.toString());
			u.pathname = p;
			if (u.protocol === "http:") u.protocol = "ws:";
			else if (u.protocol === "https:") u.protocol = "wss:";
			variants.push(u.toString());
		}
	} catch {
		variants.push("ws://localhost:8000/ws/notifications");
	}
	// Remove duplicates while preserving order
	return Array.from(new Set(variants));
}

export function NotificationsProvider({
	children,
}: {
	children: ReactNode;
}) {
	const [notifications, setNotifications] = useState<
		RealtimeNotification[]
	>([]);
	const [unread, setUnread] = useState(0);
	const wsRef = useRef<WebSocket | null>(null);
	const reconnectAttempts = useRef(0);
	const closingRef = useRef(false);

	const token =
		typeof window !== "undefined"
			? localStorage.getItem("token")
			: null;

	const addNotification = useCallback(
		(n: RealtimeNotification) => {
			setNotifications((prev) => [n, ...prev]);
			setUnread((prev) => prev + (n.leida ? 0 : 1));
		},
		[]
	);

	const fetchInitial = useCallback(async () => {
		try {
			const user = localStorage.getItem("user");
			if (!user) return;
			const parsed = JSON.parse(user);
			const userId = parsed?.id_usuario;
			if (!userId) return;
			const res = await apiFetch(
				`/notifications/user/${userId}?limit=50&offset=0`
			);
			const list: any[] = res || [];
			// Map to our internal shape
			const mapped: RealtimeNotification[] = list.map(
				(n) => ({
					id: n.id_notificacion,
					titulo: n.titulo,
					leida: n.leida,
					fecha_creacion: n.fecha_creacion,
					descripcion: n.descripcion,
					tipo: n.tipo,
				})
			);
			setNotifications(mapped);
			setUnread(mapped.filter((n) => !n.leida).length);
		} catch (e) {
			// silent
		}
	}, []);

	const connect = useCallback(() => {
		if (!token || wsRef.current) return;
		const bases = buildWsBaseVariants(WS_BASE);
		let attemptIndex = 0;
		let closedExplicit = false;

		const tryNext = () => {
			if (attemptIndex >= bases.length) {
				// Schedule reconnect cycle
				const timeout = Math.min(
					1000 * Math.pow(2, reconnectAttempts.current),
					15000
				);
				reconnectAttempts.current += 1;
				setTimeout(() => {
					if (!closingRef.current) connect();
				}, timeout);
				return;
			}
			const base = bases[attemptIndex++];
			const sep = base.includes("?") ? "&" : "?";
			const url = `${base}${sep}${WS_TOKEN_PARAM}=${encodeURIComponent(
				token
			)}`;
			let ws: WebSocket | null = null;
			try {
				ws = new WebSocket(url);
			} catch {
				tryNext();
				return;
			}
			wsRef.current = ws;
			ws.onopen = () => {
				reconnectAttempts.current = 0;
				// eslint-disable-next-line no-console
				console.info(
					"[notifications] WebSocket connected:",
					base
				);
			};
			ws.onmessage = (evt) => {
				try {
					const data = JSON.parse(evt.data);
					if (data.type === "notification") {
						addNotification({
							id: data.id,
							titulo: data.titulo,
							leida: !!data.leida,
							fecha_creacion: data.fecha_creacion,
							descripcion: data.descripcion,
							tipo: data.tipo,
						});
					}
				} catch {
					/* ignore */
				}
			};
			ws.onclose = (ev) => {
				wsRef.current = null;
				if (closingRef.current || closedExplicit) return;
				// If 403-like close (policy) attempt next variant immediately
				if (ev.code === 1008 || ev.code === 1006) {
					tryNext();
				} else {
					const timeout = Math.min(
						1000 * Math.pow(2, reconnectAttempts.current),
						15000
					);
					reconnectAttempts.current += 1;
					setTimeout(() => {
						if (!closingRef.current) connect();
					}, timeout);
				}
			};
			ws.onerror = () => {
				// Force close and attempt next
				closedExplicit = true;
				try {
					ws?.close();
				} catch {}
				wsRef.current = null;
				closedExplicit = false;
				tryNext();
			};
		};
		tryNext();
	}, [token, addNotification]);

	useEffect(() => {
		fetchInitial();
	}, [fetchInitial]);

	useEffect(() => {
		if (!token) return;
		connect();
		return () => {
			closingRef.current = true;
			wsRef.current?.close();
		};
	}, [token, connect]);

	const markAsRead = useCallback(async (id: number) => {
		try {
			await apiFetch(`/notifications/${id}/read`, {
				method: "PATCH",
			});
			setNotifications((prev) =>
				prev.map((n) =>
					n.id === id ? { ...n, leida: true } : n
				)
			);
			setUnread((prev) => Math.max(0, prev - 1));
		} catch {}
	}, []);

	const markAllAsRead = useCallback(async () => {
		try {
			const user = localStorage.getItem("user");
			if (!user) return;
			const parsed = JSON.parse(user);
			const userId = parsed?.id_usuario;
			if (!userId) return;
			await apiFetch(
				`/notifications/user/${userId}/read_all`,
				{
					method: "PATCH",
				}
			);
			setNotifications((prev) =>
				prev.map((n) => ({ ...n, leida: true }))
			);
			setUnread(0);
		} catch {
			// fallback: optimistic local only
			setNotifications((prev) =>
				prev.map((n) => ({ ...n, leida: true }))
			);
			setUnread(0);
		}
	}, [notifications]);

	return (
		<NotificationsContext.Provider
			value={{
				notifications,
				unread,
				markAsRead,
				markAllAsRead,
				addNotification,
			}}>
			{children}
		</NotificationsContext.Provider>
	);
}

export function useNotifications() {
	const ctx = React.useContext(NotificationsContext);
	if (!ctx)
		throw new Error(
			"useNotifications must be used within NotificationsProvider"
		);
	return ctx;
}
