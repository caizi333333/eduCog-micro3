/**
 * 8051 Assembly Parser - Main Parser Coordinator
 * 
 * High-performance assembly language parser that coordinates tokenization,
 * instruction parsing, operand resolution, and syntax validation.
 * 
 * Features:
 * - Complete tokenization with position tracking
 * - Two-pass parsing for label resolution
 * - Comprehensive error reporting with suggestions
 * - High-performance caching
 * - Professional diagnostics
 * - Memory-efficient processing
 * - Support for all 111 8051 instructions
 * 
 * @author EduCog-Micro Simulation Engine
 * @version 1.0.0
 */

import type {
  InstructionDefinition,
  InstructionVariant
} from '../../types/instruction-types';

import type {
  IAssemblyParser,
  ParsedInstruction,
  AssemblyParseResult,
  ParseDiagnostic,
  SourcePosition,
  Token,
  TokenType,
  TokenizeResult,
  ParserOptions,
  ParseStats,
  OperandContext,
  DirectiveType,
  ParsedDirective
} from './parser-types';

import { DEFAULT_PARSER_OPTIONS } from './parser-types';

import { COMPLETE_8051_INSTRUCTION_SET, getInstructionByMnemonic } from '../../constants/instruction-set';
import { OpcodeDecoder } from './opcode-decoder';
import { OperandResolver } from './operand-resolver';
import { SyntaxValidator } from './syntax-validator';

// ============================================================================
// TOKENIZER IMPLEMENTATION
// ============================================================================

/**
 * High-performance lexical analyzer for 8051 assembly language
 */
class AssemblyTokenizer {
  private source: string = '';
  private position: number = 0;
  private line: number = 0;
  private column: number = 0;
  private tokens: Token[] = [];

  /**
   * Tokenize assembly source code
   */
  public tokenize(source: string): TokenizeResult {
    this.source = source;
    this.position = 0;
    this.line = 0;
    this.column = 0;
    this.tokens = [];

    const errors: ParseDiagnostic[] = [];
    let identifierCount = 0;
    let commentCount = 0;

    while (this.position < this.source.length) {
      const token = this.nextToken();
      
      if (token) {
        this.tokens.push(token);
        
        if (token.type === TokenType.IDENTIFIER) identifierCount++;
        if (token.type === TokenType.COMMENT) commentCount++;
        
        if (token.type === TokenType.INVALID) {
          errors.push({
            severity: 'error',
            code: 'INVALID_TOKEN',
            message: `Invalid token: "${token.value}"`,
            position: {
              line: token.line + 1,
              column: token.column + 1,
              offset: token.offset,
              length: token.length
            }
          });
        }
      }
    }

    return {
      tokens: this.tokens,
      errors,
      stats: {
        totalTokens: this.tokens.length,
        lineCount: this.line + 1,
        commentCount,
        identifierCount
      }
    };
  }

  /**
   * Get next token from source
   */
  private nextToken(): Token | null {
    // Skip whitespace except newlines
    while (this.position < this.source.length && 
           /[ \t\r]/.test(this.source[this.position])) {
      if (this.source[this.position] === '\t') {
        this.column += 4; // Tab = 4 spaces
      } else {
        this.column++;
      }
      this.position++;
    }

    if (this.position >= this.source.length) {
      return this.createToken(TokenType.EOF, '', 0);
    }

    const start = this.position;
    const startColumn = this.column;
    const char = this.source[this.position];

    // Newline
    if (char === '\n') {
      this.position++;
      this.line++;
      this.column = 0;
      return this.createToken(TokenType.NEWLINE, char, 1, startColumn);
    }

    // Comment
    if (char === ';') {
      return this.readComment(start, startColumn);
    }

    // String literal
    if (char === '"' || char === "'") {
      return this.readStringLiteral(start, startColumn, char);
    }

    // Immediate value
    if (char === '#') {
      this.position++;
      this.column++;
      const valueToken = this.readNumericOrIdentifier(this.position, this.column);
      if (valueToken) {
        return this.createToken(
          TokenType.IMMEDIATE_VALUE,
          '#' + valueToken.value,
          valueToken.length + 1,
          startColumn
        );
      } else {
        return this.createToken(TokenType.HASH, '#', 1, startColumn);
      }
    }

    // Indirect addressing
    if (char === '@') {
      this.position++;
      this.column++;
      const regToken = this.readIdentifier(this.position, this.column);
      if (regToken) {
        return this.createToken(
          TokenType.INDIRECT,
          '@' + regToken.value,
          regToken.length + 1,
          startColumn
        );
      } else {
        return this.createToken(TokenType.AT, '@', 1, startColumn);
      }
    }

    // Single character tokens
    switch (char) {
      case ':':
        this.position++;
        this.column++;
        return this.createToken(TokenType.COLON, char, 1, startColumn);
      
      case ',':
        this.position++;
        this.column++;
        return this.createToken(TokenType.COMMA, char, 1, startColumn);
      
      case '+':
        this.position++;
        this.column++;
        return this.createToken(TokenType.PLUS, char, 1, startColumn);
      
      case '.':
        this.position++;
        this.column++;
        return this.createToken(TokenType.DOT, char, 1, startColumn);
    }

    // Numeric literal or identifier
    if (/[0-9]/.test(char)) {
      return this.readNumericLiteral(start, startColumn);
    }

    if (/[A-Za-z_]/.test(char)) {
      const token = this.readIdentifier(start, startColumn);
      if (token) {
        // Classify identifier type
        const upperValue = token.value.toUpperCase();
        
        // Check for registers
        if (/^[ABCR][0-7]?$/.test(upperValue) || upperValue === 'DPTR') {
          return this.createToken(TokenType.REGISTER, token.value, token.length, startColumn);
        }
        
        // Check for special registers (SFRs)
        const sfrNames = ['PSW', 'IE', 'IP', 'TCON', 'SCON', 'P0', 'P1', 'P2', 'P3'];
        if (sfrNames.includes(upperValue)) {
          return this.createToken(TokenType.SPECIAL_REGISTER, token.value, token.length, startColumn);
        }
        
        // Check for port pins
        if (/^P[0-3]\.[0-7]$/.test(upperValue)) {
          return this.createToken(TokenType.BIT_ADDRESS, token.value, token.length, startColumn);
        }
        
        return this.createToken(TokenType.IDENTIFIER, token.value, token.length, startColumn);
      }
    }

    // Invalid character
    this.position++;
    this.column++;
    return this.createToken(TokenType.INVALID, char, 1, startColumn);
  }

  /**
   * Read comment token
   */
  private readComment(start: number, startColumn: number): Token {
    while (this.position < this.source.length && 
           this.source[this.position] !== '\n') {
      this.position++;
      this.column++;
    }
    
    const value = this.source.substring(start, this.position);
    return this.createToken(TokenType.COMMENT, value, value.length, startColumn);
  }

  /**
   * Read string literal token
   */
  private readStringLiteral(start: number, startColumn: number, quote: string): Token {
    this.position++; // Skip opening quote
    this.column++;

    while (this.position < this.source.length) {
      const char = this.source[this.position];
      
      if (char === quote) {
        this.position++; // Skip closing quote
        this.column++;
        break;
      }
      
      if (char === '\\' && this.position + 1 < this.source.length) {
        this.position += 2; // Skip escape sequence
        this.column += 2;
      } else {
        this.position++;
        this.column++;
      }
    }

    const value = this.source.substring(start, this.position);
    return this.createToken(TokenType.STRING_LITERAL, value, value.length, startColumn);
  }

  /**
   * Read numeric literal token
   */
  private readNumericLiteral(start: number, startColumn: number): Token {
    // Handle hexadecimal (0x prefix)
    if (this.position + 1 < this.source.length && 
        this.source[this.position] === '0' &&
        this.source[this.position + 1].toLowerCase() === 'x') {
      this.position += 2;
      this.column += 2;
      
      while (this.position < this.source.length && 
             /[0-9A-Fa-f]/.test(this.source[this.position])) {
        this.position++;
        this.column++;
      }
    } else {
      // Handle decimal, then check for suffix
      while (this.position < this.source.length && 
             /[0-9A-Fa-f]/.test(this.source[this.position])) {
        this.position++;
        this.column++;
      }
      
      // Check for hex suffix (H)
      if (this.position < this.source.length && 
          this.source[this.position].toLowerCase() === 'h') {
        this.position++;
        this.column++;
      }
      
      // Check for binary suffix (B)
      if (this.position < this.source.length && 
          this.source[this.position].toLowerCase() === 'b') {
        this.position++;
        this.column++;
      }
    }

    const value = this.source.substring(start, this.position);
    return this.createToken(TokenType.NUMERIC_LITERAL, value, value.length, startColumn);
  }

  /**
   * Read identifier token
   */
  private readIdentifier(start: number, startColumn: number): Token | null {
    if (start >= this.source.length || 
        !/[A-Za-z_]/.test(this.source[start])) {
      return null;
    }

    let pos = start;
    let col = startColumn;

    // First character must be letter or underscore
    pos++;
    col++;

    // Subsequent characters can be letters, digits, or underscores
    while (pos < this.source.length && 
           /[A-Za-z0-9_]/.test(this.source[pos])) {
      pos++;
      col++;
    }

    const value = this.source.substring(start, pos);
    
    // Update position
    this.position = pos;
    this.column = col;
    
    return this.createToken(TokenType.IDENTIFIER, value, value.length, startColumn);
  }

  /**
   * Read numeric or identifier (for immediate values)
   */
  private readNumericOrIdentifier(start: number, startColumn: number): Token | null {
    const char = this.source[start];
    
    if (/[0-9]/.test(char)) {
      const saved = { position: this.position, column: this.column };
      this.position = start;
      this.column = startColumn;
      const token = this.readNumericLiteral(start, startColumn);
      if (this.position === start) {
        this.position = saved.position;
        this.column = saved.column;
        return null;
      }
      return token;
    }
    
    if (/[A-Za-z_]/.test(char)) {
      return this.readIdentifier(start, startColumn);
    }
    
    return null;
  }

  /**
   * Create token with position information
   */
  private createToken(type: TokenType, value: string, length: number, column?: number): Token {
    return {
      type,
      value,
      line: this.line,
      column: column ?? this.column - length,
      offset: this.position - length,
      length
    };
  }
}

// ============================================================================
// MAIN ASSEMBLY PARSER IMPLEMENTATION
// ============================================================================

/**
 * Main assembly parser that coordinates all parsing components
 */
export class AssemblyParser implements IAssemblyParser {
  private readonly tokenizer = new AssemblyTokenizer();
  private readonly opcodeDecoder = new OpcodeDecoder();
  private readonly operandResolver = new OperandResolver();
  private readonly syntaxValidator = new SyntaxValidator();

  private options: Required<ParserOptions>;
  private stats: ParseStats = {
    linesProcessed: 0,
    instructionCount: 0,
    labelCount: 0,
    directiveCount: 0,
    commentCount: 0,
    parseTimeMs: 0,
    instructionsPerSecond: 0
  };

  constructor(options: ParserOptions = {}) {
    this.options = { ...DEFAULT_PARSER_OPTIONS, ...options };
  }

  // ==========================================================================
  // PUBLIC API
  // ==========================================================================

  /**
   * Parse complete assembly program
   */
  public async parseProgram(source: string, options?: ParserOptions): Promise<AssemblyParseResult> {
    const startTime = performance.now();
    
    if (options) {
      this.options = { ...this.options, ...options };
    }

    // Reset statistics
    this.stats = {
      linesProcessed: 0,
      instructionCount: 0,
      labelCount: 0,
      directiveCount: 0,
      commentCount: 0,
      parseTimeMs: 0,
      instructionsPerSecond: 0
    };

    try {
      // Phase 1: Tokenization
      const tokenizeResult = this.tokenizer.tokenize(source);
      
      if (tokenizeResult.errors.length > 0 && this.options.strictMode) {
        return this.createErrorResult(tokenizeResult.errors);
      }

      // Phase 2: First pass - collect symbols and parse instructions
      const firstPassResult = await this.firstPass(tokenizeResult.tokens);
      
      // Phase 3: Second pass - resolve symbols and validate
      const secondPassResult = await this.secondPass(firstPassResult);
      
      // Phase 4: Final validation
      const finalResult = this.finalValidation(secondPassResult);

      // Update timing statistics
      const endTime = performance.now();
      finalResult.stats.parseTimeMs = endTime - startTime;
      finalResult.stats.instructionsPerSecond = finalResult.stats.instructionCount > 0
        ? (finalResult.stats.instructionCount / (finalResult.stats.parseTimeMs / 1000))
        : 0;

      return finalResult;

    } catch (error) {
      const diagnostic: ParseDiagnostic = {
        severity: 'error',
        code: 'PARSER_INTERNAL_ERROR',
        message: `Internal parser error: ${error instanceof Error ? error.message : String(error)}`,
        position: { line: 1, column: 1, offset: 0, length: 0 }
      };
      
      return this.createErrorResult([diagnostic]);
    }
  }

  /**
   * Parse single instruction
   */
  public async parseInstruction(
    line: string,
    address: number = 0,
    symbols?: Map<string, number>
  ): Promise<ParsedInstruction | null> {
    try {
      const tokens = this.tokenizer.tokenize(line).tokens;
      const symbolTable = symbols || new Map();
      
      const instruction = await this.parseInstructionFromTokens(
        tokens,
        0, // line number
        address,
        symbolTable
      );

      return instruction;

    } catch (error) {
      if (this.options.enableProfiling) {
        console.error('Instruction parse error:', error);
      }
      return null;
    }
  }

  /**
   * Tokenize source code
   */
  public tokenize(source: string): TokenizeResult {
    return this.tokenizer.tokenize(source);
  }

  /**
   * Get parser statistics
   */
  public getStats(): ParseStats {
    return { ...this.stats };
  }

  /**
   * Clear internal caches
   */
  public clearCache(): void {
    this.opcodeDecoder.clearCache();
    this.operandResolver.clearCache();
    this.syntaxValidator.clearCache();
  }

  // ==========================================================================
  // PARSING PHASES
  // ==========================================================================

  /**
   * First pass: collect symbols and parse instructions
   */
  private async firstPass(tokens: Token[]): Promise<{
    instructions: ParsedInstruction[];
    symbols: Map<string, number>;
    diagnostics: ParseDiagnostic[];
    currentAddress: number;
  }> {
    const instructions: ParsedInstruction[] = [];
    const symbols = new Map<string, number>();
    const diagnostics: ParseDiagnostic[] = [];
    let currentAddress = 0;
    let currentLine = 0;

    // Group tokens by line
    const lines = this.groupTokensByLine(tokens);

    for (const lineTokens of lines) {
      this.stats.linesProcessed++;
      
      if (lineTokens.length === 0) {
        currentLine++;
        continue;
      }

      try {
        const parseResult = await this.parseLineTokens(
          lineTokens,
          currentLine,
          currentAddress,
          symbols
        );

        if (parseResult.instruction) {
          instructions.push(parseResult.instruction);
          currentAddress += parseResult.instruction.machineCode.length;
          this.stats.instructionCount++;
        }

        if (parseResult.label) {
          symbols.set(parseResult.label, currentAddress);
          this.stats.labelCount++;
        }

        if (parseResult.newAddress !== undefined) {
          currentAddress = parseResult.newAddress;
        }

        if (parseResult.directive) {
          this.stats.directiveCount++;
        }

        diagnostics.push(...parseResult.diagnostics);

        // Check instruction limit
        if (instructions.length >= this.options.maxInstructions) {
          diagnostics.push({
            severity: 'error',
            code: 'MAX_INSTRUCTIONS_EXCEEDED',
            message: `Maximum instruction count (${this.options.maxInstructions}) exceeded`,
            position: { line: currentLine + 1, column: 1, offset: 0, length: 0 }
          });
          break;
        }

      } catch (error) {
        diagnostics.push({
          severity: 'error',
          code: 'LINE_PARSE_ERROR',
          message: `Error parsing line ${currentLine + 1}: ${error instanceof Error ? error.message : String(error)}`,
          position: { line: currentLine + 1, column: 1, offset: 0, length: 0 }
        });
      }

      currentLine++;
    }

    return {
      instructions,
      symbols,
      diagnostics,
      currentAddress
    };
  }

  /**
   * Second pass: resolve symbols and validate
   */
  private async secondPass(firstPassResult: {
    instructions: ParsedInstruction[];
    symbols: Map<string, number>;
    diagnostics: ParseDiagnostic[];
    currentAddress: number;
  }): Promise<AssemblyParseResult> {
    const { instructions, symbols, diagnostics, currentAddress } = firstPassResult;

    // Resolve symbol references in operands
    for (const instruction of instructions) {
      for (let i = 0; i < instruction.operands.length; i++) {
        const operand = instruction.operands[i];
        
        // Check if operand is a symbol reference
        if (this.isSymbolReference(operand.raw, symbols)) {
          const symbolAddress = symbols.get(operand.raw);
          if (symbolAddress !== undefined) {
            // Update operand with resolved address
            instruction.operands[i] = {
              ...operand,
              address: symbolAddress,
              value: symbolAddress
            };
            
            // Regenerate machine code if needed
            this.updateMachineCode(instruction);
          } else {
            diagnostics.push({
              severity: 'error',
              code: 'UNDEFINED_SYMBOL',
              message: `Undefined symbol: ${operand.raw}`,
              position: this.getInstructionPosition(instruction)
            });
          }
        }
      }
    }

    // Create line and address mappings
    const lineMap = new Map<number, number>();
    const addressMap = new Map<number, number>();

    instructions.forEach(instruction => {
      lineMap.set(instruction.sourceLine, instruction.address);
      addressMap.set(instruction.address, instruction.sourceLine);
    });

    return {
      instructions,
      symbols,
      diagnostics,
      programSize: currentAddress,
      lineMap,
      addressMap,
      stats: this.stats
    };
  }

  /**
   * Final validation
   */
  private finalValidation(result: AssemblyParseResult): AssemblyParseResult {
    // Validate each instruction
    result.instructions.forEach(instruction => {
      const instructionDiagnostics = this.syntaxValidator.validateInstruction(instruction);
      result.diagnostics.push(...instructionDiagnostics);
    });

    // Validate overall program structure
    const programDiagnostics = this.syntaxValidator.validateProgram(result);
    result.diagnostics.push(...programDiagnostics);

    // Check program size limit
    if (result.programSize > this.options.maxProgramSize) {
      result.diagnostics.push({
        severity: 'error',
        code: 'PROGRAM_TOO_LARGE',
        message: `Program size ${result.programSize} exceeds limit ${this.options.maxProgramSize}`,
        position: { line: 1, column: 1, offset: 0, length: 0 }
      });
    }

    return result;
  }

  // ==========================================================================
  // LINE PARSING
  // ==========================================================================

  /**
   * Parse line tokens into instruction or directive
   */
  private async parseLineTokens(
    tokens: Token[],
    lineNumber: number,
    currentAddress: number,
    symbols: Map<string, number>
  ): Promise<{
    instruction?: ParsedInstruction;
    label?: string;
    directive?: ParsedDirective;
    newAddress?: number;
    diagnostics: ParseDiagnostic[];
  }> {
    const diagnostics: ParseDiagnostic[] = [];
    let tokenIndex = 0;

    // Skip whitespace and comments
    while (tokenIndex < tokens.length && 
           (tokens[tokenIndex].type === TokenType.WHITESPACE || 
            tokens[tokenIndex].type === TokenType.COMMENT)) {
      if (tokens[tokenIndex].type === TokenType.COMMENT) {
        this.stats.commentCount++;
      }
      tokenIndex++;
    }

    if (tokenIndex >= tokens.length) {
      return { diagnostics };
    }

    // Check for label
    let label: string | undefined;
    if (tokenIndex + 1 < tokens.length && 
        tokens[tokenIndex].type === TokenType.IDENTIFIER && 
        tokens[tokenIndex + 1].type === TokenType.COLON) {
      
      label = tokens[tokenIndex].value;
      tokenIndex += 2; // Skip label and colon
      
      // Skip whitespace after label
      while (tokenIndex < tokens.length && 
             tokens[tokenIndex].type === TokenType.WHITESPACE) {
        tokenIndex++;
      }
    }

    // If no more tokens after label, return just the label
    if (tokenIndex >= tokens.length) {
      return { label, diagnostics };
    }

    // Parse instruction or directive
    const mnemonicToken = tokens[tokenIndex];
    if (mnemonicToken.type !== TokenType.IDENTIFIER) {
      diagnostics.push({
        severity: 'error',
        code: 'EXPECTED_MNEMONIC',
        message: 'Expected instruction mnemonic or directive',
        position: this.tokenToPosition(mnemonicToken)
      });
      return { label, diagnostics };
    }

    const mnemonic = mnemonicToken.value.toUpperCase();
    tokenIndex++;

    // Check if it's a directive
    const directiveType = this.getDirectiveType(mnemonic);
    if (directiveType) {
      const directive = await this.parseDirective(
        directiveType,
        tokens.slice(tokenIndex),
        lineNumber,
        currentAddress
      );
      
      return {
        label,
        directive,
        newAddress: directive.result?.newAddress,
        diagnostics: [...diagnostics, ...(directive.result?.errors || [])]
      };
    }

    // Parse instruction
    const instruction = await this.parseInstructionFromTokens(
      tokens,
      lineNumber,
      currentAddress,
      symbols,
      tokenIndex - 1, // Include mnemonic token
      label
    );

    if (instruction) {
      return { instruction, label, diagnostics };
    } else {
      diagnostics.push({
        severity: 'error',
        code: 'UNKNOWN_INSTRUCTION',
        message: `Unknown instruction: ${mnemonic}`,
        position: this.tokenToPosition(mnemonicToken)
      });
      return { label, diagnostics };
    }
  }

  /**
   * Parse instruction from tokens
   */
  private async parseInstructionFromTokens(
    tokens: Token[],
    lineNumber: number,
    address: number,
    symbols: Map<string, number>,
    startIndex: number = 0,
    label?: string
  ): Promise<ParsedInstruction | null> {
    // Find mnemonic token
    let mnemonicIndex = startIndex;
    while (mnemonicIndex < tokens.length && 
           tokens[mnemonicIndex].type !== TokenType.IDENTIFIER) {
      mnemonicIndex++;
    }

    if (mnemonicIndex >= tokens.length) {
      return null;
    }

    const mnemonicToken = tokens[mnemonicIndex];
    const mnemonic = mnemonicToken.value.toUpperCase();

    // Get instruction definition
    const definition = getInstructionByMnemonic(mnemonic);
    if (!definition) {
      return null;
    }

    // Parse operands
    const operands = await this.parseOperandsFromTokens(
      tokens.slice(mnemonicIndex + 1),
      definition,
      address,
      symbols
    );

    // Find matching variant
    const variant = this.findMatchingVariant(definition, operands);
    
    // Generate machine code
    const machineCode = this.generateMachineCode(definition, variant, operands);

    // Create source text
    const sourceText = this.reconstructSourceText(tokens);

    return {
      definition,
      variant,
      operands,
      address,
      machineCode,
      sourceLine: lineNumber,
      sourceColumn: mnemonicToken.column,
      sourceText,
      label
    };
  }

  /**
   * Parse operands from tokens
   */
  private async parseOperandsFromTokens(
    tokens: Token[],
    definition: InstructionDefinition,
    address: number,
    symbols: Map<string, number>
  ): Promise<import('../../types/instruction-types').ParsedOperand[]> {
    const operands: import('../../types/instruction-types').ParsedOperand[] = [];
    let tokenIndex = 0;

    // Skip initial whitespace
    while (tokenIndex < tokens.length && 
           tokens[tokenIndex].type === TokenType.WHITESPACE) {
      tokenIndex++;
    }

    while (tokenIndex < tokens.length) {
      // Find operand tokens until comma or end
      const operandTokens: Token[] = [];
      let level = 0;

      while (tokenIndex < tokens.length) {
        const token = tokens[tokenIndex];
        
        if (token.type === TokenType.COMMA && level === 0) {
          tokenIndex++; // Skip comma
          break;
        }
        
        if (token.type === TokenType.COMMENT || 
            token.type === TokenType.NEWLINE) {
          break;
        }

        operandTokens.push(token);
        tokenIndex++;
      }

      if (operandTokens.length > 0) {
        const operandText = this.tokensToText(operandTokens).trim();
        
        if (operandText) {
          const context: OperandContext = {
            text: operandText,
            instruction: definition,
            position: operands.length,
            currentAddress: address,
            symbols
          };

          const result = await this.operandResolver.resolve(context);
          operands.push(result.operand);
        }
      }

      // Skip whitespace after comma
      while (tokenIndex < tokens.length && 
             tokens[tokenIndex].type === TokenType.WHITESPACE) {
        tokenIndex++;
      }
    }

    return operands;
  }

  // ==========================================================================
  // UTILITY METHODS
  // ==========================================================================

  /**
   * Group tokens by line
   */
  private groupTokensByLine(tokens: Token[]): Token[][] {
    const lines: Token[][] = [];
    let currentLine: Token[] = [];
    let currentLineNumber = 0;

    for (const token of tokens) {
      if (token.line > currentLineNumber) {
        if (currentLine.length > 0) {
          lines.push(currentLine);
        }
        currentLine = [];
        currentLineNumber = token.line;
      }
      
      if (token.type !== TokenType.NEWLINE) {
        currentLine.push(token);
      }
    }

    if (currentLine.length > 0) {
      lines.push(currentLine);
    }

    return lines;
  }

  /**
   * Check if operand is a symbol reference
   */
  private isSymbolReference(operand: string, symbols: Map<string, number>): boolean {
    return symbols.has(operand) && /^[A-Za-z_][A-Za-z0-9_]*$/.test(operand);
  }

  /**
   * Update machine code after symbol resolution
   */
  private updateMachineCode(instruction: ParsedInstruction): void {
    instruction.machineCode = this.generateMachineCode(
      instruction.definition,
      instruction.variant,
      instruction.operands
    );
  }

  /**
   * Generate machine code for instruction
   */
  private generateMachineCode(
    definition: InstructionDefinition,
    variant: InstructionVariant | undefined,
    operands: import('../../types/instruction-types').ParsedOperand[]
  ): number[] {
    return this.opcodeDecoder.encode(definition, operands, variant);
  }

  /**
   * Find matching instruction variant
   */
  private findMatchingVariant(
    definition: InstructionDefinition,
    operands: import('../../types/instruction-types').ParsedOperand[]
  ): InstructionVariant | undefined {
    if (!definition.variants) {
      return undefined;
    }

    return definition.variants.find(variant => {
      if (variant.operandPattern.length !== operands.length) {
        return false;
      }

      return variant.operandPattern.every((expectedType, index) => {
        return operands[index]?.type === expectedType;
      });
    });
  }

  /**
   * Get directive type from mnemonic
   */
  private getDirectiveType(mnemonic: string): DirectiveType | null {
    switch (mnemonic) {
      case 'ORG': return DirectiveType.ORG;
      case 'DB': return DirectiveType.DB;
      case 'DW': return DirectiveType.DW;
      case 'DS': return DirectiveType.DS;
      case 'EQU': return DirectiveType.EQU;
      case 'SET': return DirectiveType.SET;
      case 'END': return DirectiveType.END;
      case 'INCLUDE': return DirectiveType.INCLUDE;
      case 'IF': return DirectiveType.IF;
      case 'ENDIF': return DirectiveType.ENDIF;
      case 'MACRO': return DirectiveType.MACRO;
      case 'ENDM': return DirectiveType.ENDM;
      default: return null;
    }
  }

  /**
   * Parse assembler directive
   */
  private async parseDirective(
    type: DirectiveType,
    tokens: Token[],
    lineNumber: number,
    currentAddress: number
  ): Promise<ParsedDirective> {
    const args = this.tokensToText(tokens).trim().split(/\s*,\s*/);
    
    const directive: ParsedDirective = {
      type,
      arguments: args.filter(arg => arg.length > 0),
      position: { line: lineNumber + 1, column: 1, offset: 0, length: 0 }
    };

    // Process directive
    switch (type) {
      case DirectiveType.ORG:
        directive.result = this.processOrgDirective(args);
        break;
      
      case DirectiveType.DB:
        directive.result = this.processDbDirective(args);
        break;
        
      case DirectiveType.DW:
        directive.result = this.processDwDirective(args);
        break;
        
      // Add more directive processing as needed
      default:
        directive.result = { errors: [] };
        break;
    }

    return directive;
  }

  /**
   * Process ORG directive
   */
  private processOrgDirective(args: string[]): import('./parser-types').DirectiveResult {
    if (args.length !== 1) {
      return {
        errors: [{
          severity: 'error',
          code: 'INVALID_ORG_ARGS',
          message: 'ORG directive requires exactly one argument',
          position: { line: 0, column: 0, offset: 0, length: 0 }
        }]
      };
    }

    try {
      const address = this.parseNumericValue(args[0]);
      return { newAddress: address, errors: [] };
    } catch (error) {
      return {
        errors: [{
          severity: 'error',
          code: 'INVALID_ORG_ADDRESS',
          message: `Invalid ORG address: ${args[0]}`,
          position: { line: 0, column: 0, offset: 0, length: 0 }
        }]
      };
    }
  }

  /**
   * Process DB directive
   */
  private processDbDirective(args: string[]): import('./parser-types').DirectiveResult {
    const data: number[] = [];
    const errors: ParseDiagnostic[] = [];

    for (const arg of args) {
      try {
        const value = this.parseNumericValue(arg);
        if (value < 0 || value > 255) {
          errors.push({
            severity: 'error',
            code: 'DB_VALUE_OUT_OF_RANGE',
            message: `DB value ${value} out of range (0-255)`,
            position: { line: 0, column: 0, offset: 0, length: 0 }
          });
        } else {
          data.push(value);
        }
      } catch (error) {
        errors.push({
          severity: 'error',
          code: 'INVALID_DB_VALUE',
          message: `Invalid DB value: ${arg}`,
          position: { line: 0, column: 0, offset: 0, length: 0 }
        });
      }
    }

    return { data, errors };
  }

  /**
   * Process DW directive
   */
  private processDwDirective(args: string[]): import('./parser-types').DirectiveResult {
    const data: number[] = [];
    const errors: ParseDiagnostic[] = [];

    for (const arg of args) {
      try {
        const value = this.parseNumericValue(arg);
        if (value < 0 || value > 65535) {
          errors.push({
            severity: 'error',
            code: 'DW_VALUE_OUT_OF_RANGE',
            message: `DW value ${value} out of range (0-65535)`,
            position: { line: 0, column: 0, offset: 0, length: 0 }
          });
        } else {
          // Store as little-endian
          data.push(value & 0xFF);
          data.push((value >> 8) & 0xFF);
        }
      } catch (error) {
        errors.push({
          severity: 'error',
          code: 'INVALID_DW_VALUE',
          message: `Invalid DW value: ${arg}`,
          position: { line: 0, column: 0, offset: 0, length: 0 }
        });
      }
    }

    return { data, errors };
  }

  /**
   * Parse numeric value in various formats
   */
  private parseNumericValue(value: string): number {
    const trimmed = value.trim().toUpperCase();

    // Hexadecimal (0xNN or NNH)
    if (trimmed.startsWith('0X')) {
      return parseInt(trimmed.substring(2), 16);
    }
    if (trimmed.endsWith('H')) {
      return parseInt(trimmed.slice(0, -1), 16);
    }

    // Binary (NNNb)
    if (trimmed.endsWith('B')) {
      return parseInt(trimmed.slice(0, -1), 2);
    }

    // Decimal (default)
    const decimal = parseInt(trimmed, 10);
    if (isNaN(decimal)) {
      throw new Error(`Invalid numeric value: ${value}`);
    }
    
    return decimal;
  }

  /**
   * Convert tokens to text
   */
  private tokensToText(tokens: Token[]): string {
    return tokens.map(token => token.value).join('');
  }

  /**
   * Reconstruct source text from tokens
   */
  private reconstructSourceText(tokens: Token[]): string {
    return tokens
      .filter(token => token.type !== TokenType.WHITESPACE && 
                      token.type !== TokenType.COMMENT)
      .map(token => token.value)
      .join(' ');
  }

  /**
   * Convert token to source position
   */
  private tokenToPosition(token: Token): SourcePosition {
    return {
      line: token.line + 1, // Convert to 1-based
      column: token.column + 1, // Convert to 1-based
      offset: token.offset,
      length: token.length
    };
  }

  /**
   * Get instruction position
   */
  private getInstructionPosition(instruction: ParsedInstruction): SourcePosition {
    return {
      line: instruction.sourceLine + 1,
      column: instruction.sourceColumn + 1,
      offset: 0,
      length: instruction.sourceText.length
    };
  }

  /**
   * Create error result
   */
  private createErrorResult(diagnostics: ParseDiagnostic[]): AssemblyParseResult {
    return {
      instructions: [],
      symbols: new Map(),
      diagnostics,
      programSize: 0,
      lineMap: new Map(),
      addressMap: new Map(),
      stats: this.stats
    };
  }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Create a new assembly parser instance
 */
export function createAssemblyParser(options?: ParserOptions): AssemblyParser {
  return new AssemblyParser(options);
}

/**
 * Quick parse of assembly source (convenience function)
 */
export async function parseAssembly(source: string, options?: ParserOptions): Promise<AssemblyParseResult> {
  const parser = createAssemblyParser(options);
  return parser.parseProgram(source);
}

// Export the main parser class
export default AssemblyParser;