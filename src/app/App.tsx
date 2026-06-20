import { useState, useEffect } from "react";
import {
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Calendar,
  CheckCircle,
  Clock,
  Send,
  ChevronRight,
  X,
  Menu,
  Lock,
  AlertCircle,
  Loader2,
} from "lucide-react";
import * as api from "../api/api";
import type { User, LetterDetail } from "../api/api";

type View = "landing" | "login" | "register" | "dashboard" | "read-letter";

const SparkleIcon = ({ size = 16, className = "" }: { size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M12 2L13.8 8.9L21 10L13.8 11.1L12 18L10.2 11.1L3 10L10.2 8.9L12 2Z" />
    <path d="M19 1L19.6 3.4L22 4L19.6 4.6L19 7L18.4 4.6L16 4L18.4 3.4L19 1Z" opacity="0.6" />
    <path d="M5 17L5.5 19L7 19.5L5.5 20L5 22L4.5 20L3 19.5L4.5 19L5 17Z" opacity="0.5" />
  </svg>
);

const BG = "linear-gradient(150deg, #0C30CC 0%, #0A29B0 45%, #07198A 100%)";

const cardCls = "rounded-3xl";
const cardStyle = {
  background: "rgba(255,255,255,0.07)",
  backdropFilter: "blur(20px)",
  border: "1px solid rgba(255,255,255,0.13)",
};
const inputStyle = {
  background: "rgba(255,255,255,0.09)",
  border: "1px solid rgba(255,255,255,0.16)",
  colorScheme: "dark" as const,
};

function ErrorBanner({ message }: { message: string }) {
  return (
    <div
      className="px-4 py-3 rounded-xl text-sm text-red-300 flex items-center gap-2"
      style={{ background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.25)" }}
    >
      <AlertCircle size={14} className="flex-shrink-0" />
      {message}
    </div>
  );
}

export default function App() {
  const [view, setView] = useState<View>("landing");
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Login form
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // Forgot password
  const [forgotSent, setForgotSent] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);

  // Register form
  const [regEmail, setRegEmail] = useState("");
  const [regPass, setRegPass] = useState("");
  const [regConfirm, setRegConfirm] = useState("");
  const [showRegPass, setShowRegPass] = useState(false);
  const [regError, setRegError] = useState("");
  const [regLoading, setRegLoading] = useState(false);

  // Letter form
  const [letterTitle, setLetterTitle] = useState("");
  const [letterBody, setLetterBody] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [letterSent, setLetterSent] = useState(false);
  const [letterLoading, setLetterLoading] = useState(false);
  const [letterError, setLetterError] = useState("");

  // Read-letter view
  const [readToken, setReadToken] = useState<string | null>(null);
  const [readLetter, setReadLetter] = useState<LetterDetail | null>(null);
  const [readLoading, setReadLoading] = useState(false);
  const [readError, setReadError] = useState("");

  const isLoggedIn = currentUser !== null;
  const userEmail = currentUser?.email ?? "";

  // ── Bootstrap: restore session + detect ?token= in URL ───────────────────
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");
    if (token) {
      setReadToken(token);
      setView("read-letter");
      return;
    }

    // Try to restore session from saved JWT
    if (api.getToken()) {
      api.getMe()
        .then((user) => {
          setCurrentUser(user);
          setView("landing");
        })
        .catch(() => {
          api.removeToken();
        });
    }
  }, []);

  // ── Fetch letter when entering read-letter view ───────────────────────────
  useEffect(() => {
    if (view !== "read-letter" || !readToken) return;
    setReadLoading(true);
    setReadError("");
    api.readLetterByToken(readToken)
      .then((letter) => setReadLetter(letter))
      .catch((err: Error) => setReadError(err.message))
      .finally(() => setReadLoading(false));
  }, [view, readToken]);

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);
    try {
      const { user } = await api.login(loginEmail, loginPass);
      setCurrentUser(user);
      setView("landing");
    } catch (err) {
      setLoginError((err as Error).message);
    } finally {
      setLoginLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!loginEmail) {
      setLoginError("Введите email, чтобы восстановить пароль");
      return;
    }
    setForgotLoading(true);
    setLoginError("");
    try {
      await api.forgotPassword(loginEmail);
      setForgotSent(true);
    } catch {
      // Always show success to avoid email enumeration
      setForgotSent(true);
    } finally {
      setForgotLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (regPass !== regConfirm) {
      setRegError("Пароли не совпадают");
      return;
    }
    setRegError("");
    setRegLoading(true);
    try {
      const { user } = await api.register(regEmail, regPass);
      setCurrentUser(user);
      setView("landing");
    } catch (err) {
      setRegError((err as Error).message);
    } finally {
      setRegLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } finally {
      setCurrentUser(null);
      setView("landing");
      setLetterSent(false);
      setLetterTitle("");
      setLetterBody("");
      setDeliveryDate("");
      setMobileOpen(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setLetterError("");
    setLetterLoading(true);
    try {
      await api.createLetter({ title: letterTitle, body: letterBody, deliverAt: deliveryDate });
      setLetterSent(true);
    } catch (err) {
      setLetterError((err as Error).message);
    } finally {
      setLetterLoading(false);
    }
  };

  const minDate = new Date(Date.now() + 86400000).toISOString().split("T")[0];

  // ── Nav ───────────────────────────────────────────────────────────────────
  const renderNav = () => (
    <nav
      className="fixed top-0 left-0 right-0 z-50 border-b"
      style={{
        background: "rgba(10,40,185,0.90)",
        backdropFilter: "blur(18px)",
        borderColor: "rgba(255,255,255,0.10)",
      }}
    >
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <button
          onClick={() => { setView(isLoggedIn ? "dashboard" : "landing"); setMobileOpen(false); }}
          className="flex items-center gap-2.5 group"
        >
          <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center group-hover:bg-white/25 transition-colors">
            <Mail size={15} className="text-white" />
          </div>
          <span
            className="font-extrabold text-white text-base tracking-tight"
            style={{ fontFamily: "Montserrat, sans-serif" }}
          >
            Письмо в будущее
          </span>
        </button>

        {/* Desktop */}
        <div className="hidden md:flex items-center gap-8">
          {!isLoggedIn && (
            <>
              <a href="#how" className="text-white/60 hover:text-white text-sm transition-colors">
                Как работает
              </a>
              <a href="#benefits" className="text-white/60 hover:text-white text-sm transition-colors">
                Преимущества
              </a>
            </>
          )}
          {isLoggedIn ? (
            <div className="flex items-center gap-4">
              <span className="text-white/45 text-sm">{userEmail}</span>
              <button
                onClick={handleLogout}
                className="px-4 py-2 text-sm text-white rounded-full border border-white/20 hover:border-white/40 hover:bg-white/5 transition-all"
              >
                Выйти
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <button
                onClick={() => setView("login")}
                className="px-5 py-2 text-sm text-white hover:text-white/80 transition-colors"
              >
                Войти
              </button>
              <button
                onClick={() => setView("register")}
                className="px-5 py-2 text-sm bg-white text-blue-800 rounded-full font-bold hover:bg-white/93 transition-colors shadow-md"
              >
                Зарегистрироваться
              </button>
            </div>
          )}
        </div>

        {/* Mobile toggle */}
        <button className="md:hidden text-white p-1" onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div
          className="md:hidden px-6 py-5 flex flex-col gap-4 border-t"
          style={{ background: "rgba(9,36,170,0.97)", borderColor: "rgba(255,255,255,0.10)" }}
        >
          {!isLoggedIn && (
            <>
              <a
                href="#how"
                className="text-white/60 text-sm"
                onClick={() => setMobileOpen(false)}
              >
                Как работает
              </a>
              <a
                href="#benefits"
                className="text-white/60 text-sm"
                onClick={() => setMobileOpen(false)}
              >
                Преимущества
              </a>
              <div className="h-px bg-white/10" />
              <button
                onClick={() => { setView("login"); setMobileOpen(false); }}
                className="text-left text-white text-sm"
              >
                Войти
              </button>
              <button
                onClick={() => { setView("register"); setMobileOpen(false); }}
                className="text-left text-white font-bold text-sm"
              >
                Зарегистрироваться
              </button>
            </>
          )}
          {isLoggedIn && (
            <button
              onClick={handleLogout}
              className="text-left text-white/60 text-sm"
            >
              Выйти
            </button>
          )}
        </div>
      )}
    </nav>
  );

  // ── Auth layout wrapper ────────────────────────────────────────────────────
  const authLayout = (formJSX: React.ReactNode, title: string, subtitle: string) => (
    <div className="min-h-screen flex flex-col" style={{ background: BG }}>
      {renderNav()}
      <div className="flex-1 flex items-center justify-center px-6 pt-24 pb-12 relative overflow-hidden">
        <div
          className="absolute top-16 right-12 w-80 h-80 rounded-full pointer-events-none"
          style={{ background: "radial-gradient(circle, rgba(96,165,250,0.16) 0%, transparent 70%)" }}
        />
        <div
          className="absolute bottom-12 left-12 w-64 h-64 rounded-full pointer-events-none"
          style={{ background: "radial-gradient(circle, rgba(147,197,253,0.10) 0%, transparent 70%)" }}
        />
        <SparkleIcon size={22} className="absolute top-28 right-[26%] text-yellow-300 opacity-55 pointer-events-none" />
        <SparkleIcon size={14} className="absolute bottom-28 left-[26%] text-white opacity-25 pointer-events-none" />

        <div className="w-full max-w-md">
          <div className={cardCls + " p-8 sm:p-10"} style={{ ...cardStyle, background: "rgba(255,255,255,0.08)" }}>
            <div className="text-center mb-8">
              <button
                onClick={() => setView("landing")}
                className="inline-flex items-center gap-2 mb-6 group"
              >
                <div className="w-11 h-11 rounded-xl bg-white/12 flex items-center justify-center group-hover:bg-white/22 transition-colors">
                  <Mail size={20} className="text-white" />
                </div>
              </button>
              <h1
                className="text-3xl font-black text-white mb-2"
                style={{ fontFamily: "Montserrat, sans-serif" }}
              >
                {title}
              </h1>
              <p className="text-white/50 text-sm">{subtitle}</p>
            </div>
            {formJSX}
          </div>
        </div>
      </div>
    </div>
  );

  // ── READ LETTER ────────────────────────────────────────────────────────────
  if (view === "read-letter")
    return (
      <div className="min-h-screen flex flex-col" style={{ background: BG }}>
        {renderNav()}
        <div className="flex-1 flex items-center justify-center px-6 pt-24 pb-16 relative overflow-hidden">
          <div
            className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full pointer-events-none"
            style={{ background: "radial-gradient(circle, rgba(96,165,250,0.15) 0%, transparent 65%)", transform: "translate(30%,-20%)" }}
          />
          <SparkleIcon size={28} className="absolute top-28 right-[25%] text-yellow-300 opacity-60 pointer-events-none" />
          <SparkleIcon size={16} className="absolute bottom-24 left-[20%] text-white opacity-25 pointer-events-none" />

          <div className="w-full max-w-2xl">
            {readLoading && (
              <div className="flex flex-col items-center gap-4 text-white/60">
                <Loader2 size={36} className="animate-spin" />
                <p className="text-sm">Открываем письмо…</p>
              </div>
            )}

            {!readLoading && readError && (
              <div className={cardCls + " p-12 text-center"} style={cardStyle}>
                <div className="text-5xl mb-6">🔒</div>
                <h2
                  className="text-2xl font-black text-white mb-3"
                  style={{ fontFamily: "Montserrat, sans-serif" }}
                >
                  Письмо недоступно
                </h2>
                <p className="text-white/50 text-sm mb-8 max-w-xs mx-auto">
                  {readError === "HTTP 403"
                    ? "Срок доставки ещё не наступил. Письмо откроется в назначенный день."
                    : readError === "HTTP 404"
                    ? "Ссылка недействительна или устарела."
                    : readError}
                </p>
                <button
                  onClick={() => { setView("landing"); window.history.pushState({}, "", "/"); }}
                  className="px-8 py-3 bg-white text-blue-800 rounded-full font-bold text-sm hover:bg-white/92 transition-all"
                >
                  На главную
                </button>
              </div>
            )}

            {!readLoading && readLetter && (
              <div className={cardCls + " overflow-hidden shadow-2xl"} style={cardStyle}>
                {/* Letter header */}
                <div
                  className="px-8 py-6 flex items-center justify-between"
                  style={{ borderBottom: "1px solid rgba(255,255,255,0.10)" }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white/12 flex items-center justify-center">
                      <Mail size={17} className="text-white" />
                    </div>
                    <div>
                      <p className="text-white font-bold text-sm">Письмо себе</p>
                      <p className="text-white/40 text-xs">
                        Написано{" "}
                        {new Date(readLetter.createdAt).toLocaleDateString("ru-RU", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-green-400 text-xs font-medium">
                    <CheckCircle size={13} />
                    Доставлено
                  </div>
                </div>

                {/* Letter body */}
                <div className="px-8 py-8">
                  <h1
                    className="text-2xl lg:text-3xl font-black text-white mb-6"
                    style={{ fontFamily: "Montserrat, sans-serif" }}
                  >
                    {readLetter.title}
                  </h1>
                  <div
                    className="text-white/80 text-base leading-relaxed whitespace-pre-wrap"
                    style={{ fontFamily: "Georgia, serif" }}
                  >
                    {readLetter.body}
                  </div>
                </div>

                {/* Footer */}
                <div
                  className="px-8 py-5 flex items-center justify-between"
                  style={{ borderTop: "1px solid rgba(255,255,255,0.10)" }}
                >
                  <p className="text-white/30 text-xs">
                    Доставлено:{" "}
                    {new Date(readLetter.deliverAt).toLocaleDateString("ru-RU", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </p>
                  <button
                    onClick={() => { setView(isLoggedIn ? "dashboard" : "register"); window.history.pushState({}, "", "/"); }}
                    className="text-white/50 hover:text-white text-xs transition-colors flex items-center gap-1"
                  >
                    {isLoggedIn ? "Написать ещё" : "Написать себе"}
                    <ArrowRight size={12} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );

  // ── LOGIN ──────────────────────────────────────────────────────────────────
  if (view === "login")
    return authLayout(
      <form onSubmit={handleLogin} className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <label className="text-white/65 text-sm font-medium">Email</label>
          <input
            type="email"
            value={loginEmail}
            onChange={(e) => setLoginEmail(e.target.value)}
            placeholder="you@example.com"
            required
            className="w-full px-4 py-3 rounded-xl text-white placeholder-white/25 text-sm focus:outline-none focus:ring-2 focus:ring-white/25 transition-all"
            style={inputStyle}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-white/65 text-sm font-medium">Пароль</label>
          <div className="relative">
            <input
              type={showLoginPass ? "text" : "password"}
              value={loginPass}
              onChange={(e) => setLoginPass(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full px-4 py-3 pr-12 rounded-xl text-white placeholder-white/25 text-sm focus:outline-none focus:ring-2 focus:ring-white/25 transition-all"
              style={inputStyle}
            />
            <button
              type="button"
              onClick={() => setShowLoginPass(!showLoginPass)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70 transition-colors"
            >
              {showLoginPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div className="flex justify-end -mt-1">
          {forgotSent ? (
            <p className="text-green-400 text-xs">Письмо отправлено, проверьте почту</p>
          ) : (
            <button
              type="button"
              onClick={handleForgotPassword}
              disabled={forgotLoading}
              className="text-white/45 hover:text-white text-xs transition-colors flex items-center gap-1.5"
            >
              {forgotLoading && <Loader2 size={11} className="animate-spin" />}
              Забыли пароль?
            </button>
          )}
        </div>

        {loginError && <ErrorBanner message={loginError} />}

        <button
          type="submit"
          disabled={loginLoading}
          className="w-full py-3.5 bg-white text-blue-800 rounded-xl font-black text-sm hover:bg-white/92 transition-all flex items-center justify-center gap-2 shadow-lg mt-1 disabled:opacity-60"
          style={{ fontFamily: "Montserrat, sans-serif" }}
        >
          {loginLoading ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
          {loginLoading ? "Входим…" : "Войти"}
        </button>

        <p className="text-center text-white/40 text-sm pt-2">
          Нет аккаунта?{" "}
          <button
            type="button"
            onClick={() => setView("register")}
            className="text-white font-bold hover:text-yellow-300 transition-colors"
          >
            Зарегистрироваться
          </button>
        </p>
      </form>,
      "С возвращением",
      "Войди в свой аккаунт, чтобы продолжить"
    );

  // ── REGISTER ───────────────────────────────────────────────────────────────
  if (view === "register")
    return authLayout(
      <form onSubmit={handleRegister} className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <label className="text-white/65 text-sm font-medium">Email</label>
          <input
            type="email"
            value={regEmail}
            onChange={(e) => setRegEmail(e.target.value)}
            placeholder="you@example.com"
            required
            className="w-full px-4 py-3 rounded-xl text-white placeholder-white/25 text-sm focus:outline-none focus:ring-2 focus:ring-white/25 transition-all"
            style={inputStyle}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-white/65 text-sm font-medium">Пароль</label>
          <div className="relative">
            <input
              type={showRegPass ? "text" : "password"}
              value={regPass}
              onChange={(e) => setRegPass(e.target.value)}
              placeholder="Минимум 8 символов"
              required
              className="w-full px-4 py-3 pr-12 rounded-xl text-white placeholder-white/25 text-sm focus:outline-none focus:ring-2 focus:ring-white/25 transition-all"
              style={inputStyle}
            />
            <button
              type="button"
              onClick={() => setShowRegPass(!showRegPass)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70 transition-colors"
            >
              {showRegPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-white/65 text-sm font-medium">Подтвердите пароль</label>
          <input
            type="password"
            value={regConfirm}
            onChange={(e) => setRegConfirm(e.target.value)}
            placeholder="Повторите пароль"
            required
            className="w-full px-4 py-3 rounded-xl text-white placeholder-white/25 text-sm focus:outline-none focus:ring-2 focus:ring-white/25 transition-all"
            style={inputStyle}
          />
        </div>

        {regError && <ErrorBanner message={regError} />}

        <button
          type="submit"
          disabled={regLoading}
          className="w-full py-3.5 bg-white text-blue-800 rounded-xl font-black text-sm hover:bg-white/92 transition-all flex items-center justify-center gap-2 shadow-lg mt-1 disabled:opacity-60"
          style={{ fontFamily: "Montserrat, sans-serif" }}
        >
          {regLoading ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
          {regLoading ? "Создаём аккаунт…" : "Зарегистрироваться"}
        </button>

        <p className="text-center text-white/35 text-xs leading-relaxed">
          Регистрируясь, вы принимаете{" "}
          <a href="#" className="text-white/60 underline hover:text-white transition-colors">
            Условия использования
          </a>{" "}
          и{" "}
          <a href="#" className="text-white/60 underline hover:text-white transition-colors">
            Политику конфиденциальности
          </a>
        </p>

        <p className="text-center text-white/40 text-sm pt-1">
          Уже есть аккаунт?{" "}
          <button
            type="button"
            onClick={() => setView("login")}
            className="text-white font-bold hover:text-yellow-300 transition-colors"
          >
            Войти
          </button>
        </p>
      </form>,
      "Создай аккаунт",
      "Начни писать письма своему будущему «я»"
    );

  // ── DASHBOARD ──────────────────────────────────────────────────────────────
  if (view === "dashboard")
    return (
      <div className="min-h-screen" style={{ background: BG }}>
        {renderNav()}

        <div className="max-w-3xl mx-auto px-6 pt-28 pb-20">
          <button
            onClick={() => setView("landing")}
            className="flex items-center gap-2 text-white/50 hover:text-white text-sm mb-8 transition-colors"
          >
            <ArrowLeft size={16} />
            На главную
          </button>
          <div className="mb-10 relative">
            <div className="absolute -top-2 right-0">
              <SparkleIcon size={24} className="text-yellow-300 opacity-65" />
            </div>
            <p className="text-white/50 text-sm font-semibold flex items-center gap-2 mb-2">
              <SparkleIcon size={11} className="text-yellow-300" />
              Добро пожаловать
            </p>
            <h1
              className="text-4xl lg:text-5xl font-black text-white leading-tight mb-3"
              style={{ fontFamily: "Montserrat, sans-serif" }}
            >
              Напиши письмо{" "}
              <br className="hidden sm:block" />
              <span style={{ color: "#FFD166" }}>будущему себе</span>
            </h1>
            <p className="text-white/50 text-base">
              Выбери дату доставки, напиши — и жди встречи с собой.
            </p>
          </div>

          {letterSent ? (
            <div className={cardCls + " p-12 text-center"} style={cardStyle}>
              <div className="w-20 h-20 rounded-2xl bg-yellow-400/12 flex items-center justify-center mx-auto mb-6 text-4xl">
                ✉️
              </div>
              <h2
                className="text-3xl font-black text-white mb-3"
                style={{ fontFamily: "Montserrat, sans-serif" }}
              >
                Письмо отправлено!
              </h2>
              <p className="text-white/55 mb-2 text-base">
                Будет доставлено{" "}
                <span className="text-white font-semibold">
                  {deliveryDate
                    ? new Date(deliveryDate).toLocaleDateString("ru-RU", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })
                    : "в выбранный день"}
                </span>
              </p>
              <p className="text-white/35 text-sm mb-8">
                Подтверждение отправлено на{" "}
                <span className="text-white/55">{userEmail}</span>
              </p>
              <button
                onClick={() => {
                  setLetterSent(false);
                  setLetterTitle("");
                  setLetterBody("");
                  setDeliveryDate("");
                }}
                className="px-8 py-3 bg-white text-blue-800 rounded-full font-bold text-sm hover:bg-white/92 transition-all shadow-md"
              >
                Написать ещё одно
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSend}
              className={cardCls + " p-8 sm:p-10 flex flex-col gap-6"}
              style={{ ...cardStyle, background: "rgba(255,255,255,0.08)" }}
            >
              <div className="flex flex-col gap-1.5">
                <label className="text-white/65 text-sm font-medium flex items-center gap-2">
                  <Mail size={14} />
                  Заголовок письма
                </label>
                <input
                  type="text"
                  value={letterTitle}
                  onChange={(e) => setLetterTitle(e.target.value)}
                  placeholder="Например: «Привет, будущий я!»"
                  required
                  className="w-full px-4 py-3 rounded-xl text-white placeholder-white/25 text-sm focus:outline-none focus:ring-2 focus:ring-white/25 transition-all"
                  style={inputStyle}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-white/65 text-sm font-medium flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <span className="text-base">✍️</span> Текст письма
                  </span>
                  <span className="text-white/30 text-xs font-normal">
                    {letterBody.length} символов
                  </span>
                </label>
                <textarea
                  value={letterBody}
                  onChange={(e) => setLetterBody(e.target.value)}
                  placeholder={"Дорогой будущий я,\n\nСегодня я хочу рассказать тебе о своих мечтах и надеждах..."}
                  rows={12}
                  required
                  className="w-full px-4 py-3.5 rounded-xl text-white placeholder-white/22 text-sm focus:outline-none focus:ring-2 focus:ring-white/25 transition-all resize-none leading-relaxed"
                  style={inputStyle}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-white/65 text-sm font-medium flex items-center gap-2">
                  <Calendar size={14} />
                  Дата доставки
                </label>
                <input
                  type="date"
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  min={minDate}
                  required
                  className="w-full px-4 py-3 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-white/25 transition-all"
                  style={inputStyle}
                />
                <p className="text-white/30 text-xs">Минимальная дата доставки — завтра</p>
              </div>

              <div
                className="flex items-start gap-3 px-4 py-3.5 rounded-xl"
                style={{
                  background: "rgba(255,209,102,0.08)",
                  border: "1px solid rgba(255,209,102,0.18)",
                }}
              >
                <CheckCircle size={15} className="text-yellow-300 mt-0.5 flex-shrink-0" />
                <p className="text-white/55 text-xs leading-relaxed">
                  Письмо будет доставлено на{" "}
                  <span className="text-white/80 font-medium">{userEmail}</span>. В письме
                  будет ссылка для чтения прямо на сайте.
                </p>
              </div>

              {letterError && <ErrorBanner message={letterError} />}

              <button
                type="submit"
                disabled={letterLoading}
                className="w-full py-4 rounded-xl font-black text-blue-900 text-base flex items-center justify-center gap-2.5 hover:opacity-90 transition-all shadow-xl disabled:opacity-60"
                style={{ background: "#FFD166", fontFamily: "Montserrat, sans-serif" }}
              >
                {letterLoading ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Send size={18} />
                )}
                {letterLoading ? "Сохраняем…" : "Отправить в будущее"}
              </button>
            </form>
          )}
        </div>
      </div>
    );

  // ── LANDING PAGE ───────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen" style={{ background: BG }}>
      {renderNav()}

      {/* ── Hero ── */}
      <section className="relative pt-32 pb-28 px-6 overflow-hidden">
        <div
          className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full pointer-events-none"
          style={{
            background: "radial-gradient(circle, rgba(96,165,250,0.18) 0%, transparent 65%)",
            transform: "translate(30%, -20%)",
          }}
        />
        <div
          className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full pointer-events-none"
          style={{
            background: "radial-gradient(circle, rgba(147,197,253,0.12) 0%, transparent 65%)",
            transform: "translate(-30%, 20%)",
          }}
        />
        <div
          className="absolute top-24 right-8 w-72 h-72 pointer-events-none"
          style={{
            background: "rgba(75,158,255,0.10)",
            borderRadius: "62% 38% 46% 54% / 60% 44% 56% 40%",
          }}
        />
        <div
          className="absolute top-36 right-20 w-52 h-52 pointer-events-none"
          style={{
            background: "rgba(147,197,253,0.07)",
            borderRadius: "42% 58% 54% 46% / 40% 60% 40% 60%",
          }}
        />
        <SparkleIcon size={24} className="absolute top-28 right-[27%] text-yellow-300 opacity-70 pointer-events-none" />
        <SparkleIcon size={13} className="absolute top-44 right-[38%] text-white opacity-30 pointer-events-none" />
        <SparkleIcon size={30} className="absolute bottom-20 right-10 text-yellow-300 opacity-45 pointer-events-none" />
        <SparkleIcon size={14} className="absolute top-60 left-[20%] text-white opacity-25 pointer-events-none" />
        <SparkleIcon size={18} className="absolute bottom-32 left-[40%] text-yellow-200 opacity-40 pointer-events-none" />

        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div>
              <div
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-8 text-xs font-semibold uppercase tracking-wider"
                style={{
                  background: "rgba(255,255,255,0.10)",
                  color: "rgba(255,255,255,0.75)",
                  border: "1px solid rgba(255,255,255,0.15)",
                }}
              >
                <SparkleIcon size={10} className="text-yellow-300" />
                Напиши себе из настоящего
              </div>

              <h1
                className="text-5xl lg:text-[3.75rem] font-black text-white leading-[1.08] mb-6"
                style={{ fontFamily: "Montserrat, sans-serif", letterSpacing: "-0.025em" }}
              >
                Письмо<br />
                <span style={{ color: "#FFD166" }}>своему</span>
                <br />
                будущему «я»
              </h1>

              <p className="text-lg text-white/65 mb-10 leading-relaxed max-w-sm">
                Напиши письмо сегодня — и получи его через год, пять или десять лет. Сохрани
                мечты, мысли и обещания самому себе.
              </p>

              <div className="flex flex-wrap gap-4 mb-12">
                {isLoggedIn ? (
                  <button
                    onClick={() => setView("dashboard")}
                    className="flex items-center gap-2.5 px-8 py-4 bg-white text-blue-800 rounded-full font-black text-base hover:bg-white/92 transition-all shadow-xl hover:-translate-y-0.5 transform"
                    style={{ fontFamily: "Montserrat, sans-serif" }}
                  >
                    Написать письмо
                    <ArrowRight size={18} />
                  </button>
                ) : (
                  <>
                    <button
              onClick={() => setView(isLoggedIn ? "dashboard" : "register")}
                      className="flex items-center gap-2.5 px-8 py-4 bg-white text-blue-800 rounded-full font-black text-base hover:bg-white/92 transition-all shadow-xl hover:-translate-y-0.5 transform"
                      style={{ fontFamily: "Montserrat, sans-serif" }}
                    >
                      Начать бесплатно
                      <ArrowRight size={18} />
                    </button>
                    <button
                      onClick={() => setView("login")}
                      className="flex items-center gap-2 px-8 py-4 rounded-full font-semibold text-base text-white transition-all hover:-translate-y-0.5 transform"
                      style={{
                        background: "rgba(255,255,255,0.08)",
                        border: "1px solid rgba(255,255,255,0.22)",
                      }}
                    >
                      Войти
                    </button>
                  </>
                )}
              </div>

              <div className="flex items-center gap-5">
                <div className="flex -space-x-2">
                  {["#E84393", "#FFD166", "#06D6A0", "#7C3AED"].map((c, i) => (
                    <div
                      key={i}
                      className="w-9 h-9 rounded-full border-2 shadow-md"
                      style={{ background: c, borderColor: "#0B2FCC" }}
                    />
                  ))}
                </div>
                <p className="text-white/50 text-sm leading-tight">
                  Уже <span className="text-white font-bold">12 000+</span> писем<br />написано
                  в будущее
                </p>
              </div>
            </div>

            {/* Right – floating letter card */}
            <div className="relative flex justify-center lg:justify-end">
              <div className="relative w-80 lg:w-96">
                <div className={cardCls + " p-7 shadow-2xl"} style={cardStyle}>
                  <div
                    className="flex items-center gap-3 mb-5 pb-5"
                    style={{ borderBottom: "1px solid rgba(255,255,255,0.10)" }}
                  >
                    <div className="w-10 h-10 rounded-xl bg-white/12 flex items-center justify-center">
                      <Mail size={17} className="text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-white text-sm font-bold">Письмо себе</p>
                      <p className="text-white/45 text-xs">Доставка: 1 января 2030</p>
                    </div>
                    <div
                      className="flex items-center gap-1 text-yellow-300 text-xs px-2.5 py-1 rounded-full"
                      style={{ background: "rgba(255,209,102,0.12)" }}
                    >
                      <Clock size={11} />
                      <span className="font-semibold">6 лет</span>
                    </div>
                  </div>

                  <div className="space-y-2.5 mb-5">
                    {[1, 0.83, 1, 0.75, 0.91, 0.67].map((w, i) => (
                      <div
                        key={i}
                        className="h-2.5 rounded-full"
                        style={{
                          background: i % 2 === 0 ? "rgba(255,255,255,0.14)" : "rgba(255,255,255,0.09)",
                          width: `${w * 100}%`,
                        }}
                      />
                    ))}
                  </div>

                  <div
                    className="flex items-center justify-between pt-3"
                    style={{ borderTop: "1px solid rgba(255,255,255,0.10)" }}
                  >
                    <span className="text-white/35 text-xs">Александр, 2024</span>
                    <div className="flex items-center gap-1.5 text-green-400 text-xs">
                      <CheckCircle size={12} />
                      <span>Защищено</span>
                    </div>
                  </div>
                </div>

                <div
                  className="absolute -top-4 -right-2 rounded-2xl px-4 py-2 text-xs font-black shadow-lg flex items-center gap-1.5"
                  style={{ background: "#FFD166", color: "#0B2FCC" }}
                >
                  <Lock size={12} />
                  Зашифровано
                </div>
                <div
                  className="absolute -bottom-4 -left-2 text-white rounded-2xl px-4 py-2 text-xs font-semibold flex items-center gap-1.5 shadow-md"
                  style={{
                    background: "rgba(255,255,255,0.10)",
                    border: "1px solid rgba(255,255,255,0.18)",
                  }}
                >
                  <Send size={12} />
                  Отправлено в будущее
                </div>
              </div>

              <SparkleIcon size={32} className="absolute -top-6 left-0 text-yellow-300 opacity-75" />
              <SparkleIcon size={18} className="absolute top-16 -right-5 text-white opacity-45" />
              <SparkleIcon size={12} className="absolute -bottom-4 right-14 text-yellow-200 opacity-55" />
            </div>
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section id="how" className="py-24 px-6" style={{ background: "rgba(0,0,0,0.18)" }}>
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2
              className="text-4xl font-black text-white mb-4"
              style={{ fontFamily: "Montserrat, sans-serif" }}
            >
              Как это работает
            </h2>
            <p className="text-white/55 text-lg max-w-lg mx-auto">
              Три простых шага — и твоё письмо путешествует сквозь время
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
            {[
              {
                num: "01",
                emoji: "🎯",
                title: "Зарегистрируйся",
                desc: "Создай аккаунт за 30 секунд. Нужны только email и пароль — никакой лишней информации.",
              },
              {
                num: "02",
                emoji: "✍️",
                title: "Напиши письмо",
                desc: "Изложи мысли, мечты, планы и обещания. Выбери точную дату доставки — через год, пять или больше.",
              },
              {
                num: "03",
                emoji: "📬",
                title: "Получи письмо",
                desc: "В выбранный день на твой email придёт ссылка. Перейди по ней и прочитай послание из прошлого.",
              },
            ].map(({ num, emoji, title, desc }, i) => (
              <div key={num} className="relative">
                <div
                  className={cardCls + " p-8 h-full transition-all duration-300 hover:-translate-y-1.5"}
                  style={cardStyle}
                >
                  <div
                    className="text-xs font-black tracking-widest mb-4"
                    style={{ color: "rgba(255,209,102,0.55)", fontFamily: "monospace" }}
                  >
                    {num}
                  </div>
                  <div className="text-4xl mb-5">{emoji}</div>
                  <h3
                    className="text-xl font-black text-white mb-3"
                    style={{ fontFamily: "Montserrat, sans-serif" }}
                  >
                    {title}
                  </h3>
                  <p className="text-white/55 text-sm leading-relaxed">{desc}</p>
                </div>
                {i < 2 && (
                  <div
                    className="hidden md:flex absolute top-1/2 -right-3 z-10 w-6 h-6 rounded-full items-center justify-center"
                    style={{
                      background: "rgba(255,255,255,0.10)",
                      color: "rgba(255,255,255,0.4)",
                      marginTop: "-12px",
                    }}
                  >
                    <ChevronRight size={14} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Benefits ── */}
      <section id="benefits" className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2
              className="text-4xl font-black text-white mb-4"
              style={{ fontFamily: "Montserrat, sans-serif" }}
            >
              Почему это важно
            </h2>
            <p className="text-white/55 text-lg max-w-lg mx-auto">
              Письмо себе — это разговор через время
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                emoji: "💌",
                title: "Только для тебя",
                desc: "Пиши искренне — никто кроме тебя не прочитает твоё письмо.",
              },
              {
                emoji: "🔒",
                title: "Полная защита",
                desc: "Письма шифруются и хранятся в безопасности до дня доставки.",
              },
              {
                emoji: "⏰",
                title: "Точная доставка",
                desc: "Выбери любую дату — мы доставим письмо день в день.",
              },
              {
                emoji: "🌟",
                title: "Навсегда бесплатно",
                desc: "Базовые функции — бесплатно. Всегда. Без скрытых условий.",
              },
            ].map(({ emoji, title, desc }) => (
              <div
                key={title}
                className={cardCls + " p-7 flex flex-col gap-4 transition-all duration-300 hover:-translate-y-1.5"}
                style={cardStyle}
              >
                <div className="text-3xl">{emoji}</div>
                <h3
                  className="text-base font-black text-white"
                  style={{ fontFamily: "Montserrat, sans-serif" }}
                >
                  {title}
                </h3>
                <p className="text-white/52 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Promise block ── */}
      <section className="py-24 px-6" style={{ background: "rgba(0,0,0,0.15)" }}>
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-xs uppercase tracking-[0.2em] text-white/35 mb-6 font-medium">
            Что тебя ждёт
          </p>
          <h2
            className="text-3xl lg:text-4xl text-white font-light leading-snug mb-16"
            style={{ fontFamily: "Georgia, serif" }}
          >
            Представь: через несколько лет<br />
            <span className="text-white/55 italic">тебе приходит письмо от себя</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-white/8 rounded-2xl overflow-hidden">
            {[
              {
                moment: "Первая секунда",
                icon: "✉️",
                text: "Ты узнаёшь свой почерк мыслей. Тот же голос — но из другого времени.",
              },
              {
                moment: "Первая минута",
                icon: "🪞",
                text: "Ты видишь себя прежнего. Страхи, которые уже прошли. Мечты, которые сбылись.",
              },
              {
                moment: "После",
                icon: "🌱",
                text: "Ты понимаешь, как далеко прошёл. И благодаришь себя за то, что написал.",
              },
            ].map(({ moment, icon, text }) => (
              <div
                key={moment}
                className="bg-white/[0.03] px-8 py-10 flex flex-col items-center text-center gap-4"
              >
                <span className="text-3xl">{icon}</span>
                <p className="text-xs uppercase tracking-widest text-white/30 font-medium">
                  {moment}
                </p>
                <p className="text-white/70 text-sm leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-24 px-6">
        <div className="max-w-2xl mx-auto text-center">
          <div
            className={cardCls + " p-12 relative overflow-hidden"}
            style={{
              background:
                "linear-gradient(135deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.05) 100%)",
              border: "1px solid rgba(255,255,255,0.14)",
            }}
          >
            <SparkleIcon size={28} className="absolute top-6 right-8 text-yellow-300 opacity-65" />
            <SparkleIcon size={14} className="absolute bottom-8 left-8 text-white opacity-22" />
            <SparkleIcon size={20} className="absolute top-12 left-16 text-yellow-200 opacity-35" />

            <div className="text-5xl mb-6">✉️</div>
            <h2
              className="text-4xl font-black text-white mb-4"
              style={{ fontFamily: "Montserrat, sans-serif" }}
            >
              Напиши себе сегодня
            </h2>
            <p className="text-white/55 mb-8 leading-relaxed text-lg max-w-md mx-auto">
              Твоё будущее «я» будет благодарно. Это займёт всего пять минут.
            </p>
            <button
              onClick={() => setView(isLoggedIn ? "dashboard" : "register")}
              className="inline-flex items-center gap-2.5 px-10 py-4 rounded-full font-black text-blue-900 text-base hover:opacity-90 transition-all shadow-xl hover:-translate-y-0.5 transform"
              style={{ background: "#FFD166", fontFamily: "Montserrat, sans-serif" }}
            >
              Написать письмо
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="py-14 px-6" style={{ borderTop: "1px solid rgba(255,255,255,0.10)" }}>
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col lg:flex-row items-start justify-between gap-10 mb-10">
            <div className="max-w-xs">
              <div className="flex items-center gap-2.5 mb-3">
                <div className="w-8 h-8 rounded-xl bg-white/12 flex items-center justify-center">
                  <Mail size={14} className="text-white" />
                </div>
                <span
                  className="font-black text-white"
                  style={{ fontFamily: "Montserrat, sans-serif" }}
                >
                  Письмо в будущее
                </span>
              </div>
              <p className="text-white/35 text-sm leading-relaxed">
                Сервис для отправки писем своему будущему «я» через email
              </p>
            </div>

            <div className="flex flex-wrap gap-x-12 gap-y-8">
              <div className="flex flex-col gap-3">
                <p className="text-white/30 text-xs uppercase tracking-wider font-semibold">
                  Навигация
                </p>
                <a href="#how" className="text-white/50 hover:text-white text-sm transition-colors">
                  Как работает
                </a>
                <a href="#benefits" className="text-white/50 hover:text-white text-sm transition-colors">
                  Преимущества
                </a>
              </div>
              <div className="flex flex-col gap-3">
                <p className="text-white/30 text-xs uppercase tracking-wider font-semibold">
                  Аккаунт
                </p>
                <button
                  onClick={() => setView("login")}
                  className="text-left text-white/50 hover:text-white text-sm transition-colors"
                >
                  Войти
                </button>
                <button
                  onClick={() => setView("register")}
                  className="text-left text-white/50 hover:text-white text-sm transition-colors"
                >
                  Зарегистрироваться
                </button>
              </div>
              <div className="flex flex-col gap-3">
                <p className="text-white/30 text-xs uppercase tracking-wider font-semibold">
                  Правовая информация
                </p>
                <a href="#" className="text-white/50 hover:text-white text-sm transition-colors">
                  Политика конфиденциальности
                </a>
                <a href="#" className="text-white/50 hover:text-white text-sm transition-colors">
                  Условия использования
                </a>
                <a href="#" className="text-white/50 hover:text-white text-sm transition-colors">
                  Контакты
                </a>
              </div>
            </div>
          </div>

          <div
            className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6"
            style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }}
          >
            <p className="text-white/22 text-xs">
              © 2026 Письмо в будущее. Все права защищены.
            </p>
            <p className="text-white/22 text-xs">Сделано с ♥ для людей, которые мечтают</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
