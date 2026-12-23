/* eslint-disable @typescript-eslint/no-explicit-any -- Expression evaluation preserves JavaScript coercion of user-defined values. */
// CSP-compliant expression parser for Formly expressions
import { isObservable, noop } from 'rxjs';
import { isPromise } from '../../utils';

type ExpressionContext = Record<string, any>;
type Expression = (context: ExpressionContext) => any;
type ExpressionFunction = (...args: any[]) => unknown;

interface MethodCall {
  optional: boolean;
  call: (receiver: any, context: ExpressionContext) => any;
}

// Capture the built-ins once. Never call a function read from the model.
const arrayIncludes = Array.prototype.includes;
const stringMethods: Record<string, (...args: any[]) => string | boolean> = {
  includes: String.prototype.includes,
  startsWith: String.prototype.startsWith,
  endsWith: String.prototype.endsWith,
  trim: String.prototype.trim,
  toLowerCase: String.prototype.toLowerCase,
  toUpperCase: String.prototype.toUpperCase,
};

// Only complete call names are available. The namespaces never enter the evaluation context.
const builtInNamespaces = new Set(['Math', 'Array', 'Object']);
const builtInFunctions: Record<string, ExpressionFunction> = {
  Number,
  String,
  Boolean,
  'Math.round': Math.round,
  'Math.floor': Math.floor,
  'Math.ceil': Math.ceil,
  'Array.isArray': Array.isArray,
  'Object.keys': Object.keys,
};

// Context names, globals, and JavaScript keywords must never become application calls.
const reservedNames = new Set(
  (
    'model field formState control prototype undefined NaN Infinity arguments eval Function globalThis window document ' +
    'process this true false null typeof instanceof new delete void in of await yield async import export default ' +
    'var let const function class extends super static enum implements interface package private protected public ' +
    'if else switch case for while do break continue return try catch finally throw with debugger'
  ).split(' '),
);

export function registerFunctions(
  functions: Record<string, ExpressionFunction>,
): ReadonlyMap<string, ExpressionFunction> {
  const registered = new Map<string, ExpressionFunction>();
  for (const name of Object.keys(functions)) {
    if (
      !/^[a-zA-Z_$][\w$]*$/.test(name) ||
      reservedNames.has(name) ||
      builtInNamespaces.has(name) ||
      Object.hasOwn(builtInFunctions, name) ||
      Object.hasOwn(Object.prototype, name)
    ) {
      throw new Error(`[Formly Error] Invalid field expression function name "${name}"`);
    }
    const fn = Object.getOwnPropertyDescriptor(functions, name)?.value;
    if (typeof fn !== 'function') {
      throw new Error(`[Formly Error] Expected a function for "${name}"`);
    }
    registered.set(name, (...args) => {
      let result: unknown;
      try {
        result = fn(...args);
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : String(cause);
        throw new Error(`${name}(): ${message}`, { cause });
      }
      if (isPromise(result) || isObservable(result)) {
        // Zone.js can replace Promise. Handle native rejections without running arbitrary thenables.
        if (Object.prototype.toString.call(result) === '[object Promise]') {
          void Promise.resolve(result).catch(noop);
        }
        throw new Error(`${name}() must return a synchronous value`);
      }
      return result;
    });
  }

  return registered;
}

// Tokenizer
enum TokenType {
  IDENTIFIER = 'IDENTIFIER',
  DOT = 'DOT',
  OPTIONAL_DOT = 'OPTIONAL_DOT',
  BRACKET_OPEN = 'BRACKET_OPEN',
  BRACKET_CLOSE = 'BRACKET_CLOSE',
  EMPTY_OBJECT = 'EMPTY_OBJECT',
  COMMA = 'COMMA',
  STRING = 'STRING',
  TEMPLATE_HEAD = 'TEMPLATE_HEAD',
  TEMPLATE_MIDDLE = 'TEMPLATE_MIDDLE',
  TEMPLATE_TAIL = 'TEMPLATE_TAIL',
  NUMBER = 'NUMBER',
  BOOLEAN = 'BOOLEAN',
  NULL = 'NULL',
  UNDEFINED = 'UNDEFINED',
  OPERATOR = 'OPERATOR',
  LOGICAL = 'LOGICAL',
  NULLISH = 'NULLISH',
  NOT = 'NOT',
  ARITHMETIC = 'ARITHMETIC',
  PAREN_OPEN = 'PAREN_OPEN',
  PAREN_CLOSE = 'PAREN_CLOSE',
  TERNARY_QUESTION = 'TERNARY_QUESTION',
  TERNARY_COLON = 'TERNARY_COLON',
  EOF = 'EOF',
}

interface Token {
  type: TokenType;
  value: any;
}

class Tokenizer {
  private pos = 0;
  private input: string;

  constructor(input: string) {
    this.input = input.trim();
  }

  tokenize(): Token[] {
    const tokens: Token[] = [];

    while (this.pos < this.input.length) {
      this.skipWhitespace();

      if (this.pos >= this.input.length) break;

      const char = this.input[this.pos];

      // A closing interpolation brace resumes the template's literal text.
      if (char === '"' || char === "'" || char === '`' || char === '}') {
        tokens.push(this.readString());
      }
      // Numbers
      else if (/\d/.test(char)) {
        tokens.push(this.readNumber());
      }
      // Identifiers and keywords
      else if (/[a-zA-Z_$]/.test(char)) {
        tokens.push(this.readIdentifier());
      }
      // Operators and symbols
      else if (char === '.') {
        tokens.push({ type: TokenType.DOT, value: '.' });
        this.pos++;
      } else if (char === '[') {
        tokens.push({ type: TokenType.BRACKET_OPEN, value: '[' });
        this.pos++;
      } else if (char === ']') {
        tokens.push({ type: TokenType.BRACKET_CLOSE, value: ']' });
        this.pos++;
      } else if (char === '{') {
        this.pos++;
        this.skipWhitespace();
        if (this.input[this.pos] !== '}') {
          throw new Error('Only empty object literals are supported');
        }
        this.pos++;
        tokens.push({ type: TokenType.EMPTY_OBJECT, value: '{}' });
      } else if (char === ',') {
        tokens.push({ type: TokenType.COMMA, value: ',' });
        this.pos++;
      } else if (char === '(') {
        tokens.push({ type: TokenType.PAREN_OPEN, value: '(' });
        this.pos++;
      } else if (char === ')') {
        tokens.push({ type: TokenType.PAREN_CLOSE, value: ')' });
        this.pos++;
      } else if (char === '?' && this.peek() === '.') {
        tokens.push({ type: TokenType.OPTIONAL_DOT, value: '?.' });
        this.pos += 2;
      } else if (char === '?' && this.peek() === '?') {
        tokens.push({ type: TokenType.NULLISH, value: '??' });
        this.pos += 2;
      } else if (char === '?') {
        tokens.push({ type: TokenType.TERNARY_QUESTION, value: '?' });
        this.pos++;
      } else if (char === ':') {
        tokens.push({ type: TokenType.TERNARY_COLON, value: ':' });
        this.pos++;
      } else if (char === '!' && this.peek() !== '=') {
        tokens.push({ type: TokenType.NOT, value: '!' });
        this.pos++;
      } else if (char === '=' || char === '!' || char === '<' || char === '>') {
        tokens.push(this.readOperator());
      } else if ((char === '+' || char === '-') && this.peek() === char) {
        throw new Error(`Unsupported operator: ${char}${char}`);
      } else if (char === '+' || char === '-' || char === '*' || char === '/' || char === '%') {
        tokens.push({ type: TokenType.ARITHMETIC, value: char });
        this.pos++;
      } else if (char === '&' && this.peek() === '&') {
        tokens.push({ type: TokenType.LOGICAL, value: '&&' });
        this.pos += 2;
      } else if (char === '|' && this.peek() === '|') {
        tokens.push({ type: TokenType.LOGICAL, value: '||' });
        this.pos += 2;
      } else {
        throw new Error(`Unexpected character: ${char} at position ${this.pos}`);
      }
    }

    tokens.push({ type: TokenType.EOF, value: null });
    return tokens;
  }

  private skipWhitespace(): void {
    while (this.pos < this.input.length && /\s/.test(this.input[this.pos])) {
      this.pos++;
    }
  }

  private peek(offset = 1): string {
    return this.input[this.pos + offset] || '';
  }

  private readString(): Token {
    const continuation = this.input[this.pos] === '}';
    const quote = continuation ? '`' : this.input[this.pos];
    this.pos++;
    let value = '';

    while (this.pos < this.input.length && this.input[this.pos] !== quote) {
      if (quote === '`' && this.input[this.pos] === '$' && this.peek() === '{') {
        this.pos += 2;
        return { type: continuation ? TokenType.TEMPLATE_MIDDLE : TokenType.TEMPLATE_HEAD, value };
      }
      const char = this.input[this.pos++];
      value += char === '\\' ? this.readEscape(quote === '`') : char;
    }

    if (this.input[this.pos] !== quote) {
      throw new Error('Unterminated string literal');
    }
    this.pos++;
    return { type: continuation ? TokenType.TEMPLATE_TAIL : TokenType.STRING, value };
  }

  private readEscape(template: boolean): string {
    const char = this.input[this.pos++];
    if (!char) throw new Error('Unterminated string literal');
    if (char === 'n') return '\n';
    if (char === 't') return '\t';
    if (char === 'r') return '\r';
    if (!template) return char;

    if (char === 'x' || char === 'u') {
      const pattern = char === 'x' ? /^([\da-f]{2})/i : /^(?:([\da-f]{4})|\{([\da-f]+)\})/i;
      const match = pattern.exec(this.input.slice(this.pos));
      if (!match) throw new Error(`Invalid template escape at position ${this.pos - 2}`);
      this.pos += match[0].length;
      return String.fromCodePoint(parseInt(match[1] ?? match[2], 16));
    }

    if (char === 'b') return '\b';
    if (char === 'f') return '\f';
    if (char === 'v') return '\v';
    if (char === '0' && !/\d/.test(this.input[this.pos])) return '\0';
    if (/\d/.test(char)) throw new Error('Numeric escapes are not supported in template literals');

    // A line continuation consumes the entire line terminator, including both characters of CRLF.
    if (char === '\r' && this.input[this.pos] === '\n') this.pos++;
    return /[\n\r\u2028\u2029]/.test(char) ? '' : char;
  }

  private readNumber(): Token {
    let value = '';

    let hasDecimal = false;
    while (this.pos < this.input.length && /[\d.]/.test(this.input[this.pos])) {
      if (this.input[this.pos] === '.') {
        if (hasDecimal) {
          throw new Error(`Invalid number format: multiple decimal points at position ${this.pos}`);
        }
        hasDecimal = true;
      }
      value += this.input[this.pos];
      this.pos++;
    }

    const parsed = parseFloat(value);
    if (isNaN(parsed)) {
      throw new Error(`Invalid number format: ${value}`);
    }

    return { type: TokenType.NUMBER, value: parsed };
  }

  private readIdentifier(): Token {
    let value = '';

    while (this.pos < this.input.length && /[a-zA-Z0-9_$]/.test(this.input[this.pos])) {
      value += this.input[this.pos];
      this.pos++;
    }

    // Check for keywords
    if (value === 'true' || value === 'false') {
      return { type: TokenType.BOOLEAN, value: value === 'true' };
    }
    if (value === 'null') {
      return { type: TokenType.NULL, value: null };
    }
    if (value === 'undefined') {
      return { type: TokenType.UNDEFINED, value: undefined };
    }

    return { type: TokenType.IDENTIFIER, value };
  }

  private readOperator(): Token {
    let op = this.input[this.pos];
    this.pos++;

    if (this.input[this.pos] === '=') {
      op += '=';
      this.pos++;
      if ((op === '==' || op === '!=') && this.input[this.pos] === '=') {
        op += '=';
        this.pos++;
      }
    } else if (op === '=') {
      throw new Error('Assignment is not supported');
    }

    return { type: TokenType.OPERATOR, value: op };
  }
}

// Parser and Evaluator
class ExpressionParser {
  private pos = 0;

  constructor(
    private readonly tokens: Token[],
    private readonly functions?: ReadonlyMap<string, ExpressionFunction>,
  ) {}

  parse(): Expression {
    const expr = this.parseTernary();
    this.consume(TokenType.EOF);
    return expr;
  }

  private parseTernary(): Expression {
    const expr = this.parseShortCircuit();

    if (this.current().type === TokenType.TERNARY_QUESTION) {
      this.consume(TokenType.TERNARY_QUESTION);
      const trueExpr = this.parseTernary();
      this.consume(TokenType.TERNARY_COLON);
      const falseExpr = this.parseTernary();

      return (context: ExpressionContext) => {
        return expr(context) ? trueExpr(context) : falseExpr(context);
      };
    }

    return expr;
  }

  private parseShortCircuit(): Expression {
    let left = this.parseComparison();

    // JavaScript requires parentheses between ?? and either && or ||.
    if (this.current().type === TokenType.NULLISH) {
      do {
        this.consume(TokenType.NULLISH);
        const right = this.parseComparison();
        const prevLeft = left;
        left = (context) => prevLeft(context) ?? right(context);
      } while (this.current().type === TokenType.NULLISH);
      return left;
    }

    left = this.parseLogicalAnd(left);
    while (this.current().type === TokenType.LOGICAL && this.current().value === '||') {
      this.consume(TokenType.LOGICAL);
      const right = this.parseLogicalAnd();
      const prevLeft = left;
      left = (context: ExpressionContext) => prevLeft(context) || right(context);
    }

    return left;
  }

  private parseLogicalAnd(left = this.parseComparison()): Expression {
    while (this.current().type === TokenType.LOGICAL && this.current().value === '&&') {
      this.consume(TokenType.LOGICAL);
      const right = this.parseComparison();
      const prevLeft = left;
      left = (context: ExpressionContext) => prevLeft(context) && right(context);
    }

    return left;
  }

  private parseComparison(): Expression {
    const left = this.parseAdditive();

    if (this.current().type === TokenType.OPERATOR) {
      const op = this.consume(TokenType.OPERATOR).value;
      const right = this.parseAdditive();

      return (context: ExpressionContext) => {
        const leftVal = left(context);
        const rightVal = right(context);

        switch (op) {
          case '===':
            return leftVal === rightVal;
          case '!==':
            return leftVal !== rightVal;
          case '==':
            return leftVal == rightVal;
          case '!=':
            return leftVal != rightVal;
          case '<':
            return leftVal < rightVal;
          case '<=':
            return leftVal <= rightVal;
          case '>':
            return leftVal > rightVal;
          case '>=':
            return leftVal >= rightVal;
          default:
            throw new Error(`Unknown operator: ${op}`);
        }
      };
    }

    return left;
  }

  private parseAdditive(): Expression {
    let left = this.parseMultiplicative();

    while (
      this.current().type === TokenType.ARITHMETIC &&
      (this.current().value === '+' || this.current().value === '-')
    ) {
      const op = this.consume(TokenType.ARITHMETIC).value;
      const right = this.parseMultiplicative();
      const prevLeft = left;

      if (op === '+') {
        left = (context: ExpressionContext) => prevLeft(context) + right(context);
      } else {
        left = (context: ExpressionContext) => prevLeft(context) - right(context);
      }
    }

    return left;
  }

  private parseMultiplicative(): Expression {
    let left = this.parseUnary();

    while (
      this.current().type === TokenType.ARITHMETIC &&
      (this.current().value === '*' || this.current().value === '/' || this.current().value === '%')
    ) {
      const op = this.consume(TokenType.ARITHMETIC).value;
      const right = this.parseUnary();
      const prevLeft = left;

      if (op === '*') {
        left = (context: ExpressionContext) => prevLeft(context) * right(context);
      } else if (op === '/') {
        left = (context: ExpressionContext) => prevLeft(context) / right(context);
      } else {
        left = (context: ExpressionContext) => prevLeft(context) % right(context);
      }
    }

    return left;
  }

  private parseUnary(): Expression {
    const token = this.current();
    if (token.type === TokenType.NOT) {
      this.consume(TokenType.NOT);
      const expr = this.parseUnary();
      return (context: ExpressionContext) => !expr(context);
    }
    if (token.type === TokenType.IDENTIFIER && token.value === 'typeof') {
      this.consume(TokenType.IDENTIFIER);
      const expr = this.parseUnary();
      return (context) => typeof expr(context);
    }
    if (token.type === TokenType.ARITHMETIC && (token.value === '+' || token.value === '-')) {
      this.consume(TokenType.ARITHMETIC);
      const expr = this.parseUnary();
      return token.value === '+' ? (context) => +expr(context) : (context) => -expr(context);
    }

    return this.parseChain();
  }

  private parseList(end: TokenType): (context: ExpressionContext) => any[] {
    const items: Expression[] = [];
    while (this.current().type !== end) {
      items.push(this.parseTernary());
      if (this.current().type !== TokenType.COMMA) break;
      this.consume(TokenType.COMMA);
    }
    this.consume(end);
    return (context) => items.map((item) => item(context));
  }

  private parsePrimary(): Expression {
    const token = this.current();

    // Parentheses
    if (token.type === TokenType.PAREN_OPEN) {
      this.consume(TokenType.PAREN_OPEN);
      const expr = this.parseTernary();
      this.consume(TokenType.PAREN_CLOSE);
      return expr;
    }

    if (token.type === TokenType.BRACKET_OPEN) {
      this.consume(TokenType.BRACKET_OPEN);
      return this.parseList(TokenType.BRACKET_CLOSE);
    }

    if (token.type === TokenType.EMPTY_OBJECT) {
      this.consume(TokenType.EMPTY_OBJECT);
      return () => ({});
    }

    if (token.type === TokenType.TEMPLATE_HEAD) {
      return this.parseTemplate();
    }

    // Literals
    if (
      token.type === TokenType.STRING ||
      token.type === TokenType.NUMBER ||
      token.type === TokenType.BOOLEAN ||
      token.type === TokenType.NULL ||
      token.type === TokenType.UNDEFINED
    ) {
      const value = token.value;
      this.pos++;
      return () => value;
    }

    if (token.type === TokenType.IDENTIFIER) {
      return this.parseIdentifier();
    }

    throw new Error(`Unexpected token: ${JSON.stringify(token)}`);
  }

  private parseTemplate(): Expression {
    const head = this.consume(TokenType.TEMPLATE_HEAD).value;
    const parts: { expression: Expression; text: string }[] = [];
    let tail: boolean;
    do {
      const expression = this.parseTernary();
      tail = this.current().type !== TokenType.TEMPLATE_MIDDLE;
      const text = this.consume(tail ? TokenType.TEMPLATE_TAIL : TokenType.TEMPLATE_MIDDLE).value;
      parts.push({ expression, text });
    } while (!tail);

    return (context) => {
      let result = head;
      for (const { expression, text } of parts) {
        result += `${expression(context)}${text}`;
      }
      return result;
    };
  }

  private parseIdentifier(): Expression {
    let name = this.consume(TokenType.IDENTIFIER).value;
    const qualified = builtInNamespaces.has(name);
    if (qualified) {
      this.consume(TokenType.DOT);
      name += '.' + this.consume(TokenType.IDENTIFIER).value;
    }

    const fn = Object.hasOwn(builtInFunctions, name) ? builtInFunctions[name] : this.functions?.get(name);
    if (fn) {
      this.consume(TokenType.PAREN_OPEN);
      const args = this.parseList(TokenType.PAREN_CLOSE);
      return (context) => fn(...args(context));
    }
    if (qualified || this.current().type === TokenType.PAREN_OPEN) {
      throw new Error(`Unsupported function: ${name}`);
    }
    return (context) => context[name];
  }

  private parseChain(): Expression {
    const base = this.parsePrimary();
    const path: (string | Expression | MethodCall)[] = [];
    while (
      this.current().type === TokenType.DOT ||
      this.current().type === TokenType.OPTIONAL_DOT ||
      this.current().type === TokenType.BRACKET_OPEN
    ) {
      const optional = this.current().type === TokenType.OPTIONAL_DOT;
      if (optional) {
        this.consume(TokenType.OPTIONAL_DOT);
      }

      if (this.current().type === TokenType.BRACKET_OPEN) {
        this.consume(TokenType.BRACKET_OPEN);
        path.push(this.parseTernary());
        this.consume(TokenType.BRACKET_CLOSE);
      } else {
        if (!optional) {
          this.consume(TokenType.DOT);
        }
        const name = this.consume(TokenType.IDENTIFIER).value;
        path.push(this.current().type === TokenType.PAREN_OPEN ? this.parseMethod(name, optional) : name);
      }
    }

    if (!path.length) return base;

    return (context) => {
      let value = base(context);
      for (const segment of path) {
        if (typeof segment === 'object') {
          if (segment.optional && value == null) return undefined;
          value = segment.call(value, context);
        } else {
          // Plain property reads have always tolerated missing intermediate values.
          if (value == null) return undefined;
          const key = typeof segment === 'function' ? segment(context) : segment;
          const property = typeof key === 'symbol' ? key : String(key);
          // Keep real JSON fields with these names, but never follow the prototype to a constructor.
          if ((property === 'constructor' || property === '__proto__') && !Object.hasOwn(value, property)) {
            return undefined;
          }
          value = value[property];
        }
      }
      return value;
    };
  }

  private parseMethod(name: string, optional: boolean): MethodCall {
    if (!Object.hasOwn(stringMethods, name)) {
      throw new Error(`Unsupported method: ${name}`);
    }
    const stringMethod = stringMethods[name];
    this.consume(TokenType.PAREN_OPEN);
    const args = this.parseList(TokenType.PAREN_CLOSE);
    return {
      optional,
      call(receiver, context) {
        if (typeof receiver === 'string') {
          return Reflect.apply(stringMethod, receiver, args(context));
        }
        if (
          name === 'includes' &&
          Array.isArray(receiver) &&
          Object.getPrototypeOf(receiver) === Array.prototype &&
          !Object.hasOwn(receiver, name)
        ) {
          return Reflect.apply(arrayIncludes, receiver, args(context));
        }
        throw new TypeError(`Invalid receiver for ${name}()`);
      },
    };
  }

  private current(): Token {
    return this.tokens[this.pos];
  }

  private consume(expectedType: TokenType): Token {
    const token = this.current();

    if (token.type !== expectedType) {
      throw new Error(`Expected ${expectedType}, got ${token.type}`);
    }

    this.pos++;
    return token;
  }
}

/**
 * Uses CSP-safe implementation
 */
export function parseExpression(
  expression: string,
  argNames: string[],
  functions?: ReadonlyMap<string, ExpressionFunction>,
): any {
  try {
    const tokenizer = new Tokenizer(expression);
    const tokens = tokenizer.tokenize();
    const parser = new ExpressionParser(tokens, functions);
    const evaluator = parser.parse();

    // Return a function that maps the args to the context
    return (...args: any[]) => {
      const context: ExpressionContext = Object.create(null);
      argNames.forEach((name, i) => {
        context[name] = args[i];
      });
      return evaluator(context);
    };
  } catch (error) {
    console.error('Expression parse error:', error);
    return undefined;
  }
}
