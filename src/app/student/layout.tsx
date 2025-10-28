// src/app/dashboard/layout.tsx
"use client";
import "@/styles/globals.css";
import React from "react";
import {
	SidebarProvider,
	SidebarTrigger,
} from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { useAuthRedirect } from "@/hooks/useAuthRedirect";
import { NotificationsProvider } from "@/components/notifications-provider";
import {
	NotificationsModalProvider,
	useNotificationsModal,
} from "@/components/notifications-modal-context";
import { NotificationsModal } from "@/components/NotificationsModal";
import { Bell } from "lucide-react";
import { useNotifications } from "@/components/notifications-provider";
import { Button } from "@/components/ui/button";

function BellButton() {
	const { setOpen } = useNotificationsModal();
	const { unread } = useNotifications();
	return (
		<button
			onClick={() => setOpen(true)}
			className="inline-flex relative justify-center items-center hover:bg-gray-100 rounded-md w-9 h-9 transition">
			<Bell className="w-5 h-5 text-gray-600" />
			{unread > 0 && (
				<span className="-top-1 -right-1 absolute bg-red-500 px-1.5 py-[2px] rounded-full font-semibold text-[10px] text-white">
					{unread > 99 ? "99+" : unread}
				</span>
			)}
		</button>
	);
}

export default function DashboardLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	useAuthRedirect("ESTUDIANTE");
	return (
		<NotificationsProvider>
			<NotificationsModalProvider>
				<div className="flex h-screen">
					<SidebarProvider>
						<AppSidebar />

						<div className="flex flex-col flex-1 overflow-hidden">
							<header className="flex items-center gap-3 p-4 border-b">
								<SidebarTrigger className="hover:bg-gray-100 p-2 rounded-md" />
								<div className="flex items-center gap-2 ml-auto">
									<BellButton />
								</div>
							</header>

							<main className="flex-1 bg-gray-50 p-6 overflow-auto">
								{children}
							</main>
						</div>
					</SidebarProvider>
					<NotificationsModal />
				</div>
			</NotificationsModalProvider>
		</NotificationsProvider>
	);
}
