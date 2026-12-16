import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  Lock,
  User as UserIcon,
  Eye,
  EyeOff,
  CheckCircle2,
  Circle,
  AlertCircle,
  RefreshCw,
  FileSpreadsheet,
  LogIn,
  UserPlus,
} from 'lucide-react';
import { AppUser, GoogleSheetConfig } from '../types';
import { DriveSpreadsheetItem } from '../services/googleSheets';
import { hashPassword, validatePasswordStrength, verifyPassword } from '../services/userAuth';
import loginWebBg from '../assets/images/login_web_bg_1797342894588.jpg';
import loginMobileBg from '../assets/images/login_mobile_bg_1797342893760.jpg';

interface LoginViewProps {
  users: AppUser[];
  sheetConfig: GoogleSheetConfig;
  googleUser: User | null;
  driveSpreadsheets: DriveSpreadsheetItem[];
  onLoginSuccess: (appUser: AppUser) => void;
  onRegisterFirstAdmin: (admin: AppUser) => void;
  onGoogleSignIn: () => Promise<void>;
  onLoadUsersFromSheet: (spreadsheetId?: string, title?: string) => Promise<AppUser[]>;
  onLoadDriveSpreadsheets: () => Promise<void>;
}

export const LoginView: React.FC<LoginViewProps> = ({
  users,
  sheetConfig,
  googleUser,
  driveSpreadsheets,
  onLoginSuccess,
  onRegisterFirstAdmin,
  onGoogleSignIn,
  onLoadUsersFromSheet,
  onLoadDriveSpreadsheets,
}) => {
  const isFirstSetup = users.length === 0;

  // Login state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // First-admin registration state
  const [nomeCompleto, setNomeCompleto] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // UI & sync state
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSyncingUsers, setIsSyncingUsers] = useState(false);
  const [showSheetImport, setShowSheetImport] = useState(false);

  const strength = validatePasswordStrength(password);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const normalizedUsername = username.trim().toLowerCase();
    if (!normalizedUsername || !password) {
      setErrorMsg('Informe o nome de usuário e a senha para acessar o sistema.');
      return;
    }

    if (!strength.valid) {
      setErrorMsg(
        'A senha deve conter letras, números e símbolos (mínimo de 6 caracteres).'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const matchedUser = users.find(
        (u) => u.username.trim().toLowerCase() === normalizedUsername
      );

      if (!matchedUser) {
        setErrorMsg('Usuário ou senha inválidos.');
        return;
      }

      if (!matchedUser.ativo) {
        setErrorMsg('Este usuário está inativo. Solicite a reativação ao administrador.');
        return;
      }

      const passwordMatches = await verifyPassword(password, matchedUser.senhaHash);
      if (!passwordMatches) {
        setErrorMsg('Usuário ou senha inválidos.');
        return;
      }

      onLoginSuccess(matchedUser);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const cleanFullName = nomeCompleto.trim();
    const cleanUsername = username.trim().toLowerCase();

    if (!cleanFullName) {
      setErrorMsg('Informe o nome completo do administrador.');
      return;
    }

    if (!cleanUsername || /\s/.test(cleanUsername) || cleanUsername.length < 3) {
      setErrorMsg('O nome de usuário deve ter ao menos 3 caracteres e não conter espaços.');
      return;
    }

    if (!strength.valid) {
      setErrorMsg(
        `A senha precisa atender aos critérios: ${strength.errors.join(', ')}.`
      );
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('A confirmação de senha não confere.');
      return;
    }

    setIsSubmitting(true);
    try {
      const senhaHash = await hashPassword(password);
      const newAdmin: AppUser = {
        id: `usr-${Date.now()}`,
        username: cleanUsername,
        nomeCompleto: cleanFullName,
        cargo: 'ADMIN',
        senhaHash,
        ativo: true,
        criadoEm: new Date().toISOString(),
      };
      onRegisterFirstAdmin(newAdmin);
    } catch {
      setErrorMsg('Não foi possível criar o usuário administrador. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSyncFromLinkedSheet = async (targetId?: string, targetTitle?: string) => {
    setErrorMsg(null);
    setInfoMsg(null);
    setIsSyncingUsers(true);
    try {
      const imported = await onLoadUsersFromSheet(targetId, targetTitle);
      if (imported.length > 0) {
        setInfoMsg(`${imported.length} usuário(s) sincronizado(s) da Planilha Google.`);
        setShowSheetImport(false);
      } else {
        setInfoMsg('Planilha conectada, mas nenhum usuário encontrado na aba Usuarios.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erro ao buscar usuários na Planilha Google.');
    } finally {
      setIsSyncingUsers(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#9ed3ff] flex flex-col justify-center items-center px-4 pt-[30vh] pb-[20vh] md:pt-12 md:pb-12 md:flex-row md:justify-end md:items-center md:pr-[6%] lg:pr-[9%] xl:pr-[11%]">
      {/* Smartphone Background (Portrait, clean without baked-in card) */}
      <img
        src={loginMobileBg}
        alt="Pax São Matheus - Login Mobile"
        className="md:hidden fixed inset-0 w-full h-full object-cover object-top select-none pointer-events-none"
      />

      {/* Web / Desktop Background (Landscape, clean without baked-in card) */}
      <img
        src={loginWebBg}
        alt="Pax São Matheus - Login Web"
        className="hidden md:block fixed inset-0 w-full h-full object-cover object-center select-none pointer-events-none"
      />

      {/* Interactive Login Card */}
      <div className="relative z-10 w-full max-w-[385px] sm:max-w-[405px] mt-6 md:mt-0">
        {/* Top Overlapping Lock Badge */}
        <div className="absolute -top-8 left-1/2 -translate-x-1/2 w-16 h-16 rounded-full bg-gradient-to-b from-[#0f5cc4] to-[#08347c] text-white flex items-center justify-center shadow-lg border-4 border-white z-20">
          {isFirstSetup ? (
            <UserPlus className="w-7 h-7 text-white" />
          ) : (
            <Lock className="w-7 h-7 text-white" />
          )}
        </div>

        <div className="bg-white/95 backdrop-blur-md border border-blue-100 rounded-[24px] shadow-[0_20px_50px_rgba(8,46,110,0.28)] px-6 pt-11 pb-6 space-y-4">
          {/* Card Heading */}
          <div className="text-center space-y-0.5">
            <h2 className="text-xl font-bold text-[#0a2d6b] tracking-tight">
              {isFirstSetup ? 'Primeiro Acesso' : 'Acesso ao Sistema'}
            </h2>
            <p className="text-xs text-slate-500">
              {isFirstSetup
                ? 'Cadastre o usuário administrador para continuar'
                : 'Informe seus dados para continuar'}
            </p>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-700">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          <form
            onSubmit={isFirstSetup ? handleRegisterAdminSubmit : handleLoginSubmit}
            className="space-y-3"
          >
            {isFirstSetup && (
              <div className="relative">
                <UserIcon className="w-4 h-4 text-[#0b3d91] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  placeholder="Nome completo do administrador"
                  value={nomeCompleto}
                  onChange={(e) => setNomeCompleto(e.target.value)}
                  className="w-full text-sm bg-slate-50/70 border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"
                />
              </div>
            )}

            <div className="relative">
              <UserIcon className="w-4 h-4 text-[#0b3d91] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                autoComplete="username"
                placeholder="Usuário"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full text-sm bg-slate-50/70 border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"
              />
            </div>

            <div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#0b3d91] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={isFirstSetup ? 'new-password' : 'current-password'}
                  placeholder="Senha"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full text-sm bg-slate-50/70 border border-slate-200 rounded-xl pl-10 pr-10 py-2.5 text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#0b3d91]/70 hover:text-[#0b3d91] p-1"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {isFirstSetup && (
                <div className="mt-2 grid grid-cols-2 gap-1 bg-slate-50 border border-slate-200 rounded-xl p-2 text-[11px]">
                  <div
                    className={`flex items-center gap-1 ${
                      strength.hasMinLength ? 'text-blue-700 font-semibold' : 'text-slate-500'
                    }`}
                  >
                    {strength.hasMinLength ? (
                      <CheckCircle2 className="w-3 h-3 shrink-0" />
                    ) : (
                      <Circle className="w-3 h-3 shrink-0" />
                    )}
                    <span>Mín. 6 caracteres</span>
                  </div>
                  <div
                    className={`flex items-center gap-1 ${
                      strength.hasLetter ? 'text-blue-700 font-semibold' : 'text-slate-500'
                    }`}
                  >
                    {strength.hasLetter ? (
                      <CheckCircle2 className="w-3 h-3 shrink-0" />
                    ) : (
                      <Circle className="w-3 h-3 shrink-0" />
                    )}
                    <span>Letras (A-Z)</span>
                  </div>
                  <div
                    className={`flex items-center gap-1 ${
                      strength.hasNumber ? 'text-blue-700 font-semibold' : 'text-slate-500'
                    }`}
                  >
                    {strength.hasNumber ? (
                      <CheckCircle2 className="w-3 h-3 shrink-0" />
                    ) : (
                      <Circle className="w-3 h-3 shrink-0" />
                    )}
                    <span>Números (0-9)</span>
                  </div>
                  <div
                    className={`flex items-center gap-1 ${
                      strength.hasSymbol ? 'text-blue-700 font-semibold' : 'text-slate-500'
                    }`}
                  >
                    {strength.hasSymbol ? (
                      <CheckCircle2 className="w-3 h-3 shrink-0" />
                    ) : (
                      <Circle className="w-3 h-3 shrink-0" />
                    )}
                    <span>Símbolos (@#!$)</span>
                  </div>
                </div>
              )}
            </div>

            {isFirstSetup && (
              <div className="relative">
                <Lock className="w-4 h-4 text-[#0b3d91] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  placeholder="Confirmar senha"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full text-sm bg-slate-50/70 border border-slate-200 rounded-xl pl-10 pr-10 py-2.5 text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#0b3d91]/70 hover:text-[#0b3d91] p-1"
                  tabIndex={-1}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 text-sm font-bold text-white bg-gradient-to-r from-[#0947a6] to-[#0c66d4] hover:from-[#073a8a] hover:to-[#0a57b8] disabled:opacity-60 rounded-xl shadow-md transition-all cursor-pointer"
            >
              {isFirstSetup ? (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>{isSubmitting ? 'Criando...' : 'Criar Administrador e Entrar'}</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>{isSubmitting ? 'Verificando...' : 'Entrar'}</span>
                </>
              )}
            </button>
          </form>

          {/* Compact Google Sheets Database Sync Link */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-500 flex items-center gap-1">
                <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                <span>Usuários via Google Sheets</span>
              </span>
              <button
                type="button"
                onClick={() => setShowSheetImport(!showSheetImport)}
                className="font-semibold text-blue-700 hover:underline"
              >
                {showSheetImport ? 'Ocultar' : 'Carregar da Planilha'}
              </button>
            </div>

            {showSheetImport && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
                {!googleUser ? (
                  <button
                    type="button"
                    onClick={onGoogleSignIn}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      />
                    </svg>
                    <span>Conectar Conta Google</span>
                  </button>
                ) : (
                  <div className="space-y-2">
                    {sheetConfig.spreadsheetId && (
                      <button
                        type="button"
                        onClick={() => handleSyncFromLinkedSheet()}
                        disabled={isSyncingUsers}
                        className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${isSyncingUsers ? 'animate-spin' : ''}`}
                        />
                        <span>
                          {isSyncingUsers
                            ? 'Sincronizando...'
                            : `Atualizar de "${sheetConfig.spreadsheetTitle}"`}
                        </span>
                      </button>
                    )}

                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-slate-600">
                        Planilhas no seu Drive:
                      </span>
                      <button
                        type="button"
                        onClick={onLoadDriveSpreadsheets}
                        className="text-[11px] font-semibold text-blue-600 hover:underline"
                      >
                        Buscar Planilhas
                      </button>
                    </div>

                    {driveSpreadsheets.length > 0 && (
                      <div className="max-h-28 overflow-y-auto divide-y divide-slate-200 border border-slate-200 rounded-lg bg-white">
                        {driveSpreadsheets.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            disabled={isSyncingUsers}
                            onClick={() => handleSyncFromLinkedSheet(s.id, s.name)}
                            className="w-full text-left px-2.5 py-1.5 text-[11px] hover:bg-blue-50 flex items-center justify-between gap-2"
                          >
                            <span className="truncate font-medium text-slate-800">{s.name}</span>
                            <span className="text-[10px] font-semibold text-blue-600 shrink-0">
                              Importar
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
