import { tool } from '@strands-agents/sdk';
import { z } from 'zod';

/**
 * Demo tools, so visitors can watch the agent decide to call a tool, run it, and use the result.
 * They run in the browser and need no network or keys.
 */

export const calculator = tool({
  name: 'calculator',
  description:
    'Evaluate an arithmetic expression exactly. Supports + - * / % ^, parentheses, decimals, and ' +
    'sqrt(), abs(), round(), floor(), ceil(). Use it for any calculation instead of doing math in your head.',
  inputSchema: z.object({ expression: z.string().describe('For example "86.40 * 0.18" or "sqrt(2) ^ 3"') }),
  callback: ({ expression }) => ({ expression, result: evaluate(expression) }),
});

export const currentTime = tool({
  name: 'current_time',
  description: "Get the current date and time, optionally in an IANA time zone such as 'Asia/Tokyo'.",
  inputSchema: z.object({ timezone: z.string().optional().describe('IANA time zone, e.g. "Europe/London"') }),
  callback: ({ timezone }) => {
    const timeZone = timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
    try {
      const formatted = new Date().toLocaleString('en-US', { timeZone, dateStyle: 'full', timeStyle: 'long' });
      return { timezone: timeZone, now: formatted };
    } catch {
      throw new Error(`Unknown time zone "${timezone}". Use an IANA name like "America/New_York".`);
    }
  },
});

export const DEMO_TOOLS = [calculator, currentTime];

// ---- a small, safe expression evaluator (no eval) --------------------------------------------

const FUNCTIONS: Record<string, (x: number) => number> = {
  sqrt: Math.sqrt,
  abs: Math.abs,
  round: Math.round,
  floor: Math.floor,
  ceil: Math.ceil,
};

export function evaluate(expression: string): number {
  const tokens = expression.match(/\d+(?:\.\d+)?|[a-z]+|[-+*/%^()]/gi);
  if (!tokens || tokens.join('') !== expression.replace(/\s+/g, '')) {
    throw new Error(`Can't parse "${expression}". Use numbers, + - * / % ^, parentheses and sqrt() etc.`);
  }
  let pos = 0;
  const peek = () => tokens[pos];
  const next = () => tokens[pos++];

  // expr := term (('+' | '-') term)*
  const expr = (): number => {
    let value = term();
    while (peek() === '+' || peek() === '-') value = next() === '+' ? value + term() : value - term();
    return value;
  };
  // term := unary (('*' | '/' | '%') unary)*
  const term = (): number => {
    let value = unary();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = next();
      const rhs = unary();
      value = op === '*' ? value * rhs : op === '/' ? value / rhs : value % rhs;
    }
    return value;
  };
  // unary := '-' unary | power   (so -2^2 is -(2^2), as in math)
  const unary = (): number => (peek() === '-' ? (next(), -unary()) : power());
  // power := atom ('^' unary)?   (right-associative: 2^3^2 is 2^9)
  const power = (): number => {
    const base = atom();
    return peek() === '^' ? (next(), base ** unary()) : base;
  };
  // atom := number | name '(' expr ')' | '(' expr ')'
  const atom = (): number => {
    const token = next();
    if (token === undefined) throw new Error('The expression ends too early.');
    if (/^\d/.test(token)) return parseFloat(token);
    if (token === '(') {
      const value = expr();
      if (next() !== ')') throw new Error('Missing closing parenthesis.');
      return value;
    }
    const fn = FUNCTIONS[token.toLowerCase()];
    if (fn && next() === '(') {
      const value = expr();
      if (next() !== ')') throw new Error('Missing closing parenthesis.');
      return fn(value);
    }
    throw new Error(`Unexpected "${token}".`);
  };

  const result = expr();
  if (pos < tokens.length) throw new Error(`Unexpected "${tokens[pos]}".`);
  if (!Number.isFinite(result)) throw new Error('The result is not a finite number (division by zero?).');
  return Number.isInteger(result) ? result : Number(result.toPrecision(12));
}
