import React, { useState } from 'react';
import {
  LogIn,
  UserPlus,
  Fingerprint,
  ScanFace,
  ShieldCheck,
  User,
  ArrowLeft,
  Lock,
  CheckCircle2,
  AlertTriangle,
  KeyRound,
} from 'lucide-react';
import { PALACIO_LOGO_URL, BRAND_INFO, LAST_ACCOUNT_KEY } from '../data/mockData';
import { RegisteredAccount, UserRole } from '../types';
import { SyncBadge } from './SyncBadge';

type ScreenView = 'home' | 'login' | 'register_select' | 'register_form';

interface AuthScreenProps {
  accounts: RegisteredAccount[];
  hasAdmin: boolean;
  online: boolean | null;
  onRefreshAccounts: () => Promise<RegisteredAccount[] | null>;
  onLoginSuccess: (account: RegisteredAccount) => void;
  onRegisterAccount: (payload: {
    name: string;
    identifier: string;
    password: string;
    role: UserRole;
    inviteCode?: string;
    biometricEnabled: boolean;
    faceIdEnabled: boolean;
  }) => Promise<{ ok: boolean; message: string; account?: RegisteredAccount }>;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  accounts,
  hasAdmin,
  online,
  onRefreshAccounts,
  onLoginSuccess,
  onRegisterAccount,
}) => {
  const [view, setView] = useState<ScreenView>('home');
  const [selectedRole, setSelectedRole] = useState<UserRole>('usuario');

  // Login state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [scanStatus, setScanStatus] = useState<{
    mode: 'biometria' | 'facial';
    text: string;
    ok: boolean;
  } | null>(null);

  // Register state
  const [regName, setRegName] = useState('');
  const [regIdentifier, setRegIdentifier] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regInviteCode, setRegInviteCode] = useState('');
  const [regBiometric, setRegBiometric] = useState(true);
  const [regFaceId, setRegFaceId] = useState(true);
  const [regFeedback, setRegFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const resetMessages = () => {
    setAuthError(null);
    setScanStatus(null);
    setRegFeedback(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    const fresh = (await onRefreshAccounts()) ?? accounts;
    const idTrim = loginIdentifier.trim().toLowerCase();
    const found = fresh.find(
      (acc) =>
        acc.identifier.toLowerCase() === idTrim && acc.password === loginPassword
    );
    if (!found) {
      setAuthError('Dados inválidos. Verifique seu identificador e senha ou cadastre-se.');
      return;
    }
    onLoginSuccess(found);
  };

  // Biometria/facial (simuladas): só entram na conta que já fez login com
  // senha NESTE aparelho. Nunca na primeira conta da lista.
  const rememberedAccount = async (
    mode: 'biometria' | 'facial'
  ): Promise<RegisteredAccount | null> => {
    let lastId: string | null = null;
    try {
      lastId = localStorage.getItem(LAST_ACCOUNT_KEY);
    } catch {
      lastId = null;
    }
    if (!lastId) return null;
    const fresh = (await onRefreshAccounts()) ?? accounts;
    const account = fresh.find((a) => a.id === lastId);
    if (!account) return null;
    const enabled = mode === 'biometria' ? account.biometricEnabled : account.faceIdEnabled;
    return enabled ? account : null;
  };

  const handleBiometricAuth = async () => {
    resetMessages();
    const eligible = await rememberedAccount('biometria');
    if (!eligible) {
      setScanStatus({
        mode: 'biometria',
        text: 'Entre primeiro com e-mail e senha neste aparelho para liberar a biometria.',
        ok: false,
      });
      return;
    }
    setScanStatus({
      mode: 'biometria',
      text: `Biometria validada para ${eligible.name}...`,
      ok: true,
    });
    setTimeout(() => {
      onLoginSuccess(eligible);
    }, 650);
  };

  const handleFaceAuth = async () => {
    resetMessages();
    const eligible = await rememberedAccount('facial');
    if (!eligible) {
      setScanStatus({
        mode: 'facial',
        text: 'Entre primeiro com e-mail e senha neste aparelho para liberar o reconhecimento facial.',
        ok: false,
      });
      return;
    }
    setScanStatus({
      mode: 'facial',
      text: `Rosto reconhecido: ${eligible.name}...`,
      ok: true,
    });
    setTimeout(() => {
      onLoginSuccess(eligible);
    }, 650);
  };

  const handleChooseRole = (role: UserRole) => {
    resetMessages();
    if (role === 'admin' && hasAdmin) {
      setRegFeedback({
        ok: false,
        text: 'Já existe 1 Administrador cadastrado no sistema. Apenas 1 Administrador é permitido.',
      });
      return;
    }
    setSelectedRole(role);
    setView('register_form');
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    const res = await onRegisterAccount({
      name: regName.trim(),
      identifier: regIdentifier.trim(),
      password: regPassword,
      role: selectedRole,
      inviteCode: selectedRole === 'usuario' ? regInviteCode.trim().toUpperCase() : undefined,
      biometricEnabled: regBiometric,
      faceIdEnabled: regFaceId,
    });
    setRegFeedback({ ok: res.ok, text: res.message });
    if (res.ok && res.account) {
      setTimeout(() => {
        onLoginSuccess(res.account!);
      }, 750);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#050505] px-4 py-10 text-[#FFFBEB]">
      <div className="pointer-events-none absolute -top-28 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-[#FACC15]/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 right-1/4 h-72 w-72 rounded-full bg-[#CA8A04]/15 blur-3xl" />

      <div className="relative z-10 w-full max-w-md rounded-3xl border border-[#FACC15]/30 bg-[#0D0D10] p-7 shadow-2xl">
        {/* Topo com Logo */}
        <div className="flex flex-col items-center text-center border-b border-[#FACC15]/15 pb-5">
          <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border border-[#FACC15]/35 bg-[#050505] p-1.5 shadow-lg shadow-[#FACC15]/15">
            <img
              src={PALACIO_LOGO_URL}
              alt={BRAND_INFO.name}
              className="h-full w-full object-contain"
            />
          </div>
          <h1 className="mt-3 font-display-condensed text-3xl font-extrabold uppercase tracking-wide text-[#FFFBEB]">
            Palácio <span className="text-[#FACC15]">Bebidas</span>
          </h1>
          <p className="text-xs text-[#FEF08A]/75">{BRAND_INFO.subtitle}</p>
          <div className="mt-3">
            <SyncBadge online={online} />
          </div>
        </div>

        {/* TELA INICIAL: APENAS Entre, Cadastre, Biometria e Reconhecimento Facial */}
        {view === 'home' && (
          <div className="mt-6 space-y-3.5">
            <button
              type="button"
              onClick={() => {
                resetMessages();
                setView('login');
              }}
              className="btn-primary-orange flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#FACC15] to-[#CA8A04] py-3.5 text-sm font-black uppercase tracking-wider text-[#050505] shadow-lg shadow-[#FACC15]/25 transition hover:brightness-105"
            >
              <LogIn className="h-4 w-4" />
              <span>Entre</span>
            </button>

            <button
              type="button"
              onClick={() => {
                resetMessages();
                setView('register_select');
              }}
              className="btn-outline-cyan flex w-full items-center justify-center gap-2.5 rounded-2xl border border-[#FACC15]/50 bg-[#FACC15]/10 py-3.5 text-sm font-extrabold uppercase tracking-wider text-[#FEF08A] transition hover:bg-[#FACC15] hover:text-[#050505]"
            >
              <UserPlus className="h-4 w-4" />
              <span>Cadastre</span>
            </button>

            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleBiometricAuth}
                className="flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-[#050505] px-4 py-3.5 text-xs font-extrabold uppercase tracking-wider text-[#FFFBEB] transition hover:border-[#FACC15]/60 hover:text-[#FACC15]"
              >
                <Fingerprint className="h-4 w-4 text-[#FACC15]" />
                <span>Biometria</span>
              </button>

              <button
                type="button"
                onClick={handleFaceAuth}
                className="flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-[#050505] px-4 py-3.5 text-xs font-extrabold uppercase tracking-wider text-[#FFFBEB] transition hover:border-[#FACC15]/60 hover:text-[#FACC15]"
              >
                <ScanFace className="h-4 w-4 text-[#FACC15]" />
                <span>Reconhecimento Facial</span>
              </button>
            </div>

            {scanStatus && (
              <div
                className={`mt-3 flex items-center gap-2 rounded-xl border p-3 text-xs font-semibold ${
                  scanStatus.ok
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                }`}
              >
                {scanStatus.ok ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                )}
                <span>{scanStatus.text}</span>
              </div>
            )}
          </div>
        )}

        {/* TELA DE ENTRAR */}
        {view === 'login' && (
          <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display-condensed text-xl font-extrabold uppercase tracking-wide text-[#FFFBEB]">
                Entre na Conta
              </h2>
              <button
                type="button"
                onClick={() => {
                  resetMessages();
                  setView('home');
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#FEF08A]/80 hover:text-[#FACC15]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Voltar</span>
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#FEF08A]">
                E-mail, Telefone ou Usuário
              </label>
              <input
                type="text"
                value={loginIdentifier}
                onChange={(e) => setLoginIdentifier(e.target.value)}
                required
                placeholder="Digite seu e-mail ou usuário"
                className="w-full rounded-xl border border-white/15 bg-[#050505] px-4 py-2.5 text-xs text-[#FFFBEB] outline-none focus:border-[#FACC15]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#FEF08A]">
                Senha
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-3 h-3.5 w-3.5 text-[#FACC15]" />
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-white/15 bg-[#050505] py-2.5 pl-9 pr-4 text-xs text-[#FFFBEB] outline-none focus:border-[#FACC15]"
                />
              </div>
            </div>

            {authError && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 p-3 text-xs font-semibold text-rose-300">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              className="btn-primary-orange flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FACC15] to-[#CA8A04] py-3 text-xs font-black uppercase tracking-wider text-[#050505]"
            >
              <LogIn className="h-4 w-4" />
              <span>Confirmar Entrada</span>
            </button>
          </form>
        )}

        {/* SELEÇÃO APÓS CLICAR EM CADASTRE: ADMINISTRADOR OU USUÁRIO */}
        {view === 'register_select' && (
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display-condensed text-xl font-extrabold uppercase tracking-wide text-[#FFFBEB]">
                Escolha o Tipo de Cadastro
              </h2>
              <button
                type="button"
                onClick={() => {
                  resetMessages();
                  setView('home');
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#FEF08A]/80 hover:text-[#FACC15]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Voltar</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleChooseRole('admin')}
              disabled={hasAdmin}
              className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition ${
                hasAdmin
                  ? 'cursor-not-allowed border-white/10 bg-[#050505]/60 opacity-55'
                  : 'border-[#FACC15]/40 bg-[#050505] hover:border-[#FACC15]'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FACC15]/15 text-[#FACC15]">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-[#FFFBEB]">Administrador</p>
                  <p className="text-[11px] text-[#FEF08A]/75">
                    {hasAdmin
                      ? 'Limite atingido: já existe 1 Administrador cadastrado'
                      : 'Único (máx. 1) • Gerador de código e controle de visibilidade'}
                  </p>
                </div>
              </div>
              <span className="rounded-lg bg-[#FACC15]/20 px-2.5 py-1 text-[10px] font-bold uppercase text-[#FACC15]">
                {hasAdmin ? 'Ocupado' : '1 Vaga'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleChooseRole('usuario')}
              className="flex w-full items-center justify-between rounded-2xl border border-white/15 bg-[#050505] p-4 text-left transition hover:border-[#FACC15]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FACC15]/15 text-[#FACC15]">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-[#FFFBEB]">Usuário</p>
                  <p className="text-[11px] text-[#FEF08A]/75">
                    Acesso à vitrine e pedidos conforme opções liberadas pelo admin
                  </p>
                </div>
              </div>
              <span className="rounded-lg bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase text-[#FEF08A]">
                Cadastrar
              </span>
            </button>

            {regFeedback && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 p-3 text-xs font-semibold text-rose-300">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{regFeedback.text}</span>
              </div>
            )}
          </div>
        )}

        {/* FORMULÁRIO DE CADASTRO (ADMINISTRADOR OU USUÁRIO) */}
        {view === 'register_form' && (
          <form onSubmit={handleRegisterSubmit} className="mt-6 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {selectedRole === 'admin' ? (
                  <ShieldCheck className="h-4 w-4 text-[#FACC15]" />
                ) : (
                  <User className="h-4 w-4 text-[#FACC15]" />
                )}
                <h2 className="font-display-condensed text-xl font-extrabold uppercase tracking-wide text-[#FFFBEB]">
                  Cadastro — {selectedRole === 'admin' ? 'Administrador' : 'Usuário'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  resetMessages();
                  setView('register_select');
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#FEF08A]/80 hover:text-[#FACC15]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Voltar</span>
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#FEF08A]">
                Nome Completo
              </label>
              <input
                type="text"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                required
                placeholder="Seu nome completo"
                className="w-full rounded-xl border border-white/15 bg-[#050505] px-3.5 py-2.5 text-xs text-[#FFFBEB] outline-none focus:border-[#FACC15]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#FEF08A]">
                E-mail ou Telefone
              </label>
              <input
                type="text"
                value={regIdentifier}
                onChange={(e) => setRegIdentifier(e.target.value)}
                required
                placeholder="ex: nome@email.com ou (37) 99999-0000"
                className="w-full rounded-xl border border-white/15 bg-[#050505] px-3.5 py-2.5 text-xs text-[#FFFBEB] outline-none focus:border-[#FACC15]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#FEF08A]">
                Senha de Acesso
              </label>
              <input
                type="password"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                required
                placeholder="Crie uma senha"
                className="w-full rounded-xl border border-white/15 bg-[#050505] px-3.5 py-2.5 text-xs text-[#FFFBEB] outline-none focus:border-[#FACC15]"
              />
            </div>

            {selectedRole === 'usuario' && (
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-[#FEF08A]">
                  <KeyRound className="h-3.5 w-3.5 text-[#FACC15]" />
                  <span>Código de convite do Administrador (obrigatório)</span>
                </label>
                <input
                  type="text"
                  value={regInviteCode}
                  onChange={(e) => setRegInviteCode(e.target.value.toUpperCase())}
                  placeholder="Ex: PAL-1234" required
                  className="w-full rounded-xl border border-[#FACC15]/25 bg-[#050505] px-3.5 py-2.5 font-mono text-xs font-bold text-[#FACC15] outline-none focus:border-[#FACC15]"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-[#050505] px-3 py-2 text-[#FFFBEB]">
                <input
                  type="checkbox"
                  checked={regBiometric}
                  onChange={(e) => setRegBiometric(e.target.checked)}
                  className="accent-[#FACC15]"
                />
                <Fingerprint className="h-3.5 w-3.5 text-[#FACC15]" />
                <span>Biometria</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-[#050505] px-3 py-2 text-[#FFFBEB]">
                <input
                  type="checkbox"
                  checked={regFaceId}
                  onChange={(e) => setRegFaceId(e.target.checked)}
                  className="accent-[#FACC15]"
                />
                <ScanFace className="h-3.5 w-3.5 text-[#FACC15]" />
                <span>Face ID</span>
              </label>
            </div>

            {regFeedback && (
              <div
                className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-semibold ${
                  regFeedback.ok
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                }`}
              >
                {regFeedback.ok ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                )}
                <span>{regFeedback.text}</span>
              </div>
            )}

            <button
              type="submit"
              className="btn-primary-orange flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FACC15] to-[#CA8A04] py-3 text-xs font-black uppercase tracking-wider text-[#050505]"
            >
              <UserPlus className="h-4 w-4" />
              <span>
                Concluir Cadastro de {selectedRole === 'admin' ? 'Administrador' : 'Usuário'}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
