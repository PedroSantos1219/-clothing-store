import type { Access, FieldAccess } from 'payload';

type Papel = 'owner' | 'operacoes' | 'marketing' | 'contabilidade';

/**
 * Permite acesso se o admin tem um dos papéis indicados.
 * Owner tem acesso a tudo por defeito.
 */
export const requerPapel = (...papeis: Papel[]): Access => {
  return ({ req }) => {
    const user = req.user as { papel?: Papel } | null;
    if (!user) return false;
    if (user.papel === 'owner') return true;
    return user.papel !== undefined && papeis.includes(user.papel);
  };
};

export const requerPapelField = (...papeis: Papel[]): FieldAccess => {
  return ({ req }) => {
    const user = req.user as { papel?: Papel } | null;
    if (!user) return false;
    if (user.papel === 'owner') return true;
    return user.papel !== undefined && papeis.includes(user.papel);
  };
};

export const apenasOwner: Access = ({ req }) => {
  const user = req.user as { papel?: Papel } | null;
  return user?.papel === 'owner';
};

export const admin: Access = ({ req }) => Boolean(req.user);
