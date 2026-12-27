"use client";

import { usePathname } from "next/navigation";
import pb from "@/lib/pocketbase";
import Link from "next/link";
import Image from "next/image";
import { useTransition } from "react";
import type { User } from "@/types";
import { clearAuthCookieAndRedirect } from "@/lib/actions-auth";

type HeaderProps = {
  user: Pick<User, "id" | "name" | "avatar" | "role"> | null;
  canReadDocs: boolean;
};

export default function Header({ user, canReadDocs }: HeaderProps) {
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  if (
    pathname === "/" || pathname === "/vincular-cuenta" ||
    pathname.startsWith("/docentes") || pathname.startsWith("/estudiantes") ||
    (user?.role === "docente" && pathname.startsWith("/courses/"))
  ) {
    return null;
  }

  const handleLogout = () => {
    pb.authStore.clear();
    startTransition(() => {
      clearAuthCookieAndRedirect();
    });
  };

  return (
    <header className="bg-[var(--color-background)] py-6 px-6 relative z-50">
      <div className="container mx-auto max-w-7xl flex flex-wrap justify-between items-center gap-4">
        <Link href="/" className="font-headline font-bold text-xl text-[var(--color-on-surface)] hover:opacity-80 transition-opacity flex items-center gap-3">
          <Image 
            src="/epixum-logo.png" 
            alt="Epixum Logo" 
            width={32} 
            height={32} 
            className="w-8 h-8 object-contain"
          />
          <span>Epixum - Data Stack</span>
        </Link>
        <div className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-4">
          {user?.role === 'admin' && (
            <nav aria-label="Administración" className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link 
                href="/admin/users" 
                className="text-sm font-medium text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)] transition-colors"
              >
                Usuarios
              </Link>
              <Link 
                href="/admin/courses" 
                className="text-sm font-medium text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)] transition-colors"
              >
                Cursos
              </Link>
              <Link 
                href="/admin/enrollments" 
                className="text-sm font-medium text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)] transition-colors"
              >
                Solicitudes
              </Link>
              {canReadDocs && (
                <Link
                  href="/docs"
                  prefetch={false}
                  aria-current={pathname === "/docs" ? "page" : undefined}
                  className="text-sm font-medium text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)] aria-[current=page]:text-primary transition-colors"
                >
                  Documentación de la API
                </Link>
              )}
            </nav>
          )}
          {user ? (
            <div className="flex items-center gap-6">
              <Link href="/profile" className="flex items-center gap-3 px-4 py-2 bg-[var(--color-surface-container-low)] hover:bg-[var(--color-surface-container)] rounded-full transition-colors border border-[var(--color-outline-variant)]">
                {user.avatar ? (
                  <img 
                    src={`${process.env.NEXT_PUBLIC_POCKETBASE_URL}/api/files/_pb_users_auth_/${user.id}/${user.avatar}`} 
                    className="w-6 h-6 rounded-full object-cover"
                    alt=""
                  />
                ) : (
                  <span className="material-symbols-outlined text-[1.25rem] text-[var(--color-on-surface-variant)]">account_circle</span>
                )}
                <span className="text-sm font-medium text-[var(--color-on-surface)]">
                 {user.name} 
                 <span className="ml-2 text-[var(--color-on-surface-variant)] font-normal">({user.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : 'Estudiante'})</span>
                </span>
              </Link>
              <button 
                onClick={handleLogout}
                disabled={isPending}
                className="text-sm font-medium text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)] transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[1.25rem]">{isPending ? "hourglass_empty" : "logout"}</span>
                <span className="hidden sm:inline">{isPending ? "Cerrando..." : "Cerrar Sesión"}</span>
              </button>
            </div>
          ) : (
            <Link 
              href="/"
              className="text-sm font-bold text-[var(--color-on-surface)] bg-[var(--color-surface-container-highest)] hover:bg-[var(--color-surface-container)] px-6 py-3 rounded-full transition-colors flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[1.25rem]">login</span>
              Ingresar
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
