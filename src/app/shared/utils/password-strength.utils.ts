export const COMMON_PASSWORDS: ReadonlySet<string> = new Set([
  '12345678',
  '123456789',
  '1234567890',
  'password',
  'password1',
  'password123',
  'passw0rd',
  'qwerty',
  'qwerty123',
  'qwertyuiop',
  'abc12345',
  'abcd1234',
  'admin123',
  'admin1234',
  'evalpro',
  'evalpro123',
  'evalpro2025',
  'evalpro2026',
  'iloveyou',
  'welcome1',
  'letmein1',
  'football',
  'baseball',
  'princess',
  'sunshine',
  '11111111',
  '00000000',
  '87654321',
  '12341234',
  '123123123',
  'contraseña',
  'contrasena',
  'contrasena123',
  'buap1234',
  'buap2025',
  'buap2026',
]);

export interface PasswordUserInputs {
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
}

export type PasswordStrengthLevel = 'empty' | 'very-weak' | 'weak' | 'acceptable' | 'strong';

export interface PasswordStrengthChecks {
  minLength: boolean;
  notNumericOnly: boolean;
  notSimilarToUser: boolean;
  notCommon: boolean;
  hasStrongVariety: boolean;
}

export interface PasswordStrengthEvaluation {
  hasInput: boolean;
  checks: PasswordStrengthChecks;
  score: 0 | 1 | 2 | 3 | 4;
  percentage: 0 | 25 | 50 | 75 | 100;
  level: PasswordStrengthLevel;
  label: '' | 'Muy débil' | 'Débil' | 'Aceptable' | 'Fuerte';
  barClass: string;
  textClass: string;
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function isNumericOnlyPassword(password: string): boolean {
  return password.length > 0 && /^\d+$/.test(password);
}

export function isCommonPassword(password: string): boolean {
  if (!password) return false;
  const rawLower = password.trim().toLowerCase();
  const normalized = normalizeText(password);
  return COMMON_PASSWORDS.has(rawLower) || COMMON_PASSWORDS.has(normalized);
}

export function isSimilarToUserInputs(
  password: string,
  userInputs?: PasswordUserInputs | null
): boolean {
  if (!password || !userInputs) return false;

  const normalizedPassword = normalizeText(password);
  if (normalizedPassword.length < 3) return false;

  const sources: string[] = [];
  if (userInputs.firstName) {
    sources.push(userInputs.firstName);
  }
  if (userInputs.lastName) {
    sources.push(userInputs.lastName);
  }
  if (userInputs.email) {
    const localPart = userInputs.email.split('@')[0];
    if (localPart) {
      sources.push(localPart);
    }
  }

  const tokens = sources
    .flatMap((source) => source.split(/[\s._-]+/))
    .map((token) => normalizeText(token))
    .filter((token) => token.length >= 3);

  return tokens.some(
    (token) => normalizedPassword.includes(token) || token.includes(normalizedPassword)
  );
}

export function evaluatePasswordStrength(
  password: string,
  userInputs?: PasswordUserInputs | null
): PasswordStrengthEvaluation {
  if (!password) {
    return {
      hasInput: false,
      checks: {
        minLength: false,
        notNumericOnly: false,
        notSimilarToUser: false,
        notCommon: false,
        hasStrongVariety: false,
      },
      score: 0,
      percentage: 0,
      level: 'empty',
      label: '',
      barClass: 'bg-gray-300 dark:bg-gray-600',
      textClass: 'text-gray-500 dark:text-gray-400',
    };
  }

  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSymbol = /[^a-zA-Z0-9]/.test(password);
  const categories = [hasLower, hasUpper, hasDigit, hasSymbol].filter(Boolean).length;

  const checks: PasswordStrengthChecks = {
    minLength: password.length >= 8,
    notNumericOnly: !isNumericOnlyPassword(password),
    notSimilarToUser: !isSimilarToUserInputs(password, userInputs),
    notCommon: !isCommonPassword(password),
    hasStrongVariety: categories === 4 || (categories >= 3 && password.length >= 12),
  };

  const passesDjango =
    checks.minLength &&
    checks.notNumericOnly &&
    checks.notSimilarToUser &&
    checks.notCommon;

  if (!passesDjango) {
    return {
      hasInput: true,
      checks,
      score: 1,
      percentage: 25,
      level: 'very-weak',
      label: 'Muy débil',
      barClass: 'bg-red-500',
      textClass: 'text-red-600 dark:text-red-400',
    };
  }

  if (checks.hasStrongVariety) {
    return {
      hasInput: true,
      checks,
      score: 4,
      percentage: 100,
      level: 'strong',
      label: 'Fuerte',
      barClass: 'bg-green-500',
      textClass: 'text-green-600 dark:text-green-400',
    };
  }

  if (categories >= 3 || password.length >= 10) {
    return {
      hasInput: true,
      checks,
      score: 3,
      percentage: 75,
      level: 'acceptable',
      label: 'Aceptable',
      barClass: 'bg-yellow-500',
      textClass: 'text-yellow-600 dark:text-yellow-400',
    };
  }

  return {
    hasInput: true,
    checks,
    score: 2,
    percentage: 50,
    level: 'weak',
    label: 'Débil',
    barClass: 'bg-orange-500',
    textClass: 'text-orange-600 dark:text-orange-400',
  };
}
