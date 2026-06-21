import { ASTNode, Position } from '@/types/ast';
import { generateId } from '@/utils/cancelable';

interface Token {
  type: string;
  value: string;
  startPosition: Position;
  endPosition: Position;
  startIndex: number;
  endIndex: number;
}

function tokenize(code: string): Token[] {
  const tokens: Token[] = [];
  const lines = code.split('\n');
  let index = 0;

  const keywords = new Set([
    'function', 'const', 'let', 'var', 'return', 'if', 'else', 'for', 'while',
    'class', 'import', 'export', 'default', 'from', 'async', 'await', 'new',
    'def', 'return', 'if', 'elif', 'else', 'for', 'while', 'class', 'import',
    'fn', 'let', 'mut', 'pub', 'use', 'mod', 'struct', 'impl', 'match',
    'func', 'package', 'import', 'var', 'type', 'struct', 'interface', 'map',
  ]);

  for (let row = 0; row < lines.length; row++) {
    const line = lines[row];
    let col = 0;

    while (col < line.length) {
      const char = line[col];

      if (/\s/.test(char)) {
        col++;
        index++;
        continue;
      }

      if (char === '/' && line[col + 1] === '/') {
        const startCol = col;
        const startIndex = index;
        while (col < line.length) {
          col++;
          index++;
        }
        tokens.push({
          type: 'comment',
          value: line.substring(startCol, col),
          startPosition: { row, column: startCol },
          endPosition: { row, column: col },
          startIndex,
          endIndex: index,
        });
        continue;
      }

      if (char === '"' || char === "'" || char === '`') {
        const quote = char;
        const startCol = col;
        const startIndex = index;
        col++;
        index++;
        while (col < line.length && line[col] !== quote) {
          if (line[col] === '\\') {
            col++;
            index++;
          }
          col++;
          index++;
        }
        if (col < line.length) {
          col++;
          index++;
        }
        tokens.push({
          type: 'string',
          value: line.substring(startCol, col),
          startPosition: { row, column: startCol },
          endPosition: { row, column: col },
          startIndex,
          endIndex: index,
        });
        continue;
      }

      if (/[0-9]/.test(char)) {
        const startCol = col;
        const startIndex = index;
        while (col < line.length && /[0-9.]/.test(line[col])) {
          col++;
          index++;
        }
        tokens.push({
          type: 'number',
          value: line.substring(startCol, col),
          startPosition: { row, column: startCol },
          endPosition: { row, column: col },
          startIndex,
          endIndex: index,
        });
        continue;
      }

      if (/[a-zA-Z_$]/.test(char)) {
        const startCol = col;
        const startIndex = index;
        while (col < line.length && /[a-zA-Z0-9_$]/.test(line[col])) {
          col++;
          index++;
        }
        const word = line.substring(startCol, col);
        const type = keywords.has(word) ? 'keyword' : 'identifier';
        tokens.push({
          type,
          value: word,
          startPosition: { row, column: startCol },
          endPosition: { row, column: col },
          startIndex,
          endIndex: index,
        });
        continue;
      }

      if (/[{}()\[\];,.<>:=+\-*/%!&|?]/.test(char)) {
        let op = char;
        const startCol = col;
        const startIndex = index;

        const twoChar = char + line[col + 1];
        if (['==', '!=', '<=', '>=', '&&', '||', '->', '=>', '++', '--'].includes(twoChar)) {
          op = twoChar;
          col += 2;
          index += 2;
        } else {
          col++;
          index++;
        }

        tokens.push({
          type: 'operator',
          value: op,
          startPosition: { row, column: startCol },
          endPosition: { row, column: col },
          startIndex,
          endIndex: index,
        });
        continue;
      }

      col++;
      index++;
    }

    index++;
  }

  return tokens;
}

class MockParser {
  parse(code: string): ASTNode {
    const tokens = tokenize(code);
    const lines = code.split('\n');
    const lastLine = lines.length - 1;
    const lastCol = lines[lastLine]?.length || 0;

    const root: ASTNode = {
      id: generateId(),
      type: 'program',
      startPosition: { row: 0, column: 0 },
      endPosition: { row: lastLine, column: lastCol },
      startIndex: 0,
      endIndex: code.length,
      children: [],
      isNamed: true,
      text: code,
    };

    this.parseStatements(tokens, 0, root, code);

    return root;
  }

  private parseStatements(tokens: Token[], startIdx: number, parent: ASTNode, code: string): number {
    let i = startIdx;
    let currentStatement: ASTNode | null = null;

    while (i < tokens.length) {
      const token = tokens[i];

      if (token.type === 'comment') {
        parent.children.push(this.createLeafNode(token, code));
        i++;
        continue;
      }

      if (!currentStatement) {
        if (token.type === 'keyword' && ['function', 'def', 'fn', 'func'].includes(token.value)) {
          currentStatement = this.createFunctionNode(tokens, i, code);
          i = this.findMatchingBrace(tokens, i + 1) + 1;
          parent.children.push(currentStatement);
          currentStatement = null;
          continue;
        }

        if (token.type === 'keyword' && ['if', 'while', 'for'].includes(token.value)) {
          currentStatement = this.createIfNode(tokens, i, code);
          const braceIdx = this.findMatchingBrace(tokens, i);
          if (braceIdx > 0) {
            i = braceIdx + 1;
          } else {
            i = tokens.length;
          }
          parent.children.push(currentStatement);
          currentStatement = null;
          continue;
        }

        if (token.type === 'keyword' && ['return'].includes(token.value)) {
          const stmt = this.createReturnNode(tokens, i, code);
          parent.children.push(stmt);
          i = stmt.endIndex;
          i = this.advanceToStatementEnd(tokens, i);
          currentStatement = null;
          continue;
        }

        if (token.type === 'keyword' && ['const', 'let', 'var', 'package', 'import', 'use'].includes(token.value)) {
          const stmt = this.createDeclarationNode(tokens, i, code);
          parent.children.push(stmt);
          i = this.advanceToStatementEnd(tokens, this.findTokenEnd(tokens, i));
          currentStatement = null;
          continue;
        }

        if (token.type === 'identifier') {
          const nextToken = tokens[i + 1];
          if (nextToken && nextToken.value === '(') {
            const stmt = this.createExpressionStatement(tokens, i, code);
            parent.children.push(stmt);
            i = this.advanceToStatementEnd(tokens, this.findTokenEnd(tokens, i));
            currentStatement = null;
            continue;
          }
        }

        const expr = this.parseExpression(tokens, i, code);
        if (expr) {
          parent.children.push(expr);
          i = this.advanceToStatementEnd(tokens, this.findTokenEnd(tokens, i));
        } else {
          i++;
        }
      }
    }

    return i;
  }

  private createFunctionNode(tokens: Token[], startIdx: number, code: string): ASTNode {
    const keywordToken = tokens[startIdx];
    const nameToken = tokens[startIdx + 1];
    const firstToken = tokens[startIdx];

    const braceStart = this.findToken(tokens, startIdx, '{');
    const braceEnd = braceStart >= 0 ? this.findMatchingBrace(tokens, braceStart) : -1;

    const endIndex = braceEnd >= 0 ? tokens[braceEnd].endIndex : tokens[tokens.length - 1].endIndex;
    const endPos = braceEnd >= 0 ? tokens[braceEnd].endPosition : tokens[tokens.length - 1].endPosition;

    const funcNode: ASTNode = {
      id: generateId(),
      type: 'function_declaration',
      startPosition: firstToken.startPosition,
      endPosition: endPos,
      startIndex: firstToken.startIndex,
      endIndex,
      children: [],
      isNamed: true,
      text: code.substring(firstToken.startIndex, endIndex),
    };

    funcNode.children.push(this.createLeafNode(keywordToken, code));

    if (nameToken && nameToken.type === 'identifier') {
      funcNode.children.push(this.createLeafNode(nameToken, code));
    }

    const paramStart = this.findToken(tokens, startIdx, '(');
    const paramEnd = paramStart >= 0 ? this.findMatchingParen(tokens, paramStart) : -1;

    if (paramStart >= 0 && paramEnd >= 0) {
      const paramsNode: ASTNode = {
        id: generateId(),
        type: 'formal_parameters',
        startPosition: tokens[paramStart].startPosition,
        endPosition: tokens[paramEnd].endPosition,
        startIndex: tokens[paramStart].startIndex,
        endIndex: tokens[paramEnd].endIndex,
        children: [],
        isNamed: true,
        text: code.substring(tokens[paramStart].startIndex, tokens[paramEnd].endIndex),
      };

      for (let i = paramStart + 1; i < paramEnd; i++) {
        if (tokens[i].type !== 'operator' || tokens[i].value === ',') {
          if (tokens[i].type === 'identifier') {
            paramsNode.children.push(this.createLeafNode(tokens[i], code));
          }
        }
      }

      funcNode.children.push(paramsNode);
    }

    if (braceStart >= 0 && braceEnd >= 0) {
      const bodyNode: ASTNode = {
        id: generateId(),
        type: 'statement_block',
        startPosition: tokens[braceStart].startPosition,
        endPosition: tokens[braceEnd].endPosition,
        startIndex: tokens[braceStart].startIndex,
        endIndex: tokens[braceEnd].endIndex,
        children: [],
        isNamed: true,
        text: code.substring(tokens[braceStart].startIndex, tokens[braceEnd].endIndex),
      };

      const bodyTokens = tokens.filter(
        (t, idx) => idx > braceStart && idx < braceEnd
      );
      this.parseBodyStatements(bodyTokens, bodyNode, code);

      funcNode.children.push(bodyNode);
    }

    return funcNode;
  }

  private parseBodyStatements(tokens: Token[], parent: ASTNode, code: string): void {
    let i = 0;
    while (i < tokens.length) {
      const token = tokens[i];

      if (token.type === 'keyword' && ['if', 'while', 'for'].includes(token.value)) {
        const ifNode = this.createIfNode(tokens, i, code);
        parent.children.push(ifNode);
        const braceIdx = this.findToken(tokens, i, '{');
        const endBrace = braceIdx >= 0 ? this.findMatchingBraceInTokens(tokens, braceIdx) : -1;
        i = endBrace >= 0 ? endBrace + 1 : i + 1;
        continue;
      }

      if (token.type === 'keyword' && ['return'].includes(token.value)) {
        const returnNode = this.createReturnNode(tokens, i, code);
        parent.children.push(returnNode);
        i = this.findNextStatement(tokens, i);
        continue;
      }

      if (token.type === 'keyword' && ['let', 'const', 'var', 'mut'].includes(token.value)) {
        const declNode = this.createDeclarationNode(tokens, i, code);
        parent.children.push(declNode);
        i = this.findNextStatement(tokens, i);
        continue;
      }

      if (token.type === 'identifier' || token.type === 'number' || token.type === 'string') {
        const nextToken = tokens[i + 1];
        if (nextToken && (nextToken.value === '(' || nextToken.value === '.')) {
          const exprStmt = this.createExpressionStatement(tokens, i, code);
          parent.children.push(exprStmt);
          i = this.findNextStatement(tokens, i);
          continue;
        }
        if (nextToken && nextToken.value === '=') {
          const assignNode = this.createAssignmentNode(tokens, i, code);
          parent.children.push(assignNode);
          i = this.findNextStatement(tokens, i);
          continue;
        }
      }

      i++;
    }
  }

  private createIfNode(tokens: Token[], startIdx: number, code: string): ASTNode {
    const firstToken = tokens[startIdx];
    const braceStart = this.findToken(tokens, startIdx, '{');
    const braceEnd = braceStart >= 0 ? this.findMatchingBrace(tokens, braceStart) : -1;

    const endIndex = braceEnd >= 0 ? tokens[braceEnd].endIndex : tokens[tokens.length - 1].endIndex;
    const endPos = braceEnd >= 0 ? tokens[braceEnd].endPosition : tokens[tokens.length - 1].endPosition;

    const ifNode: ASTNode = {
      id: generateId(),
      type: 'if_statement',
      startPosition: firstToken.startPosition,
      endPosition: endPos,
      startIndex: firstToken.startIndex,
      endIndex,
      children: [],
      isNamed: true,
      text: code.substring(firstToken.startIndex, endIndex),
    };

    ifNode.children.push(this.createLeafNode(firstToken, code));

    const parenStart = this.findToken(tokens, startIdx, '(');
    const parenEnd = parenStart >= 0 ? this.findMatchingParen(tokens, parenStart) : -1;

    if (parenStart >= 0 && parenEnd >= 0) {
      const conditionNode: ASTNode = {
        id: generateId(),
        type: 'binary_expression',
        startPosition: tokens[parenStart].startPosition,
        endPosition: tokens[parenEnd].endPosition,
        startIndex: tokens[parenStart].startIndex,
        endIndex: tokens[parenEnd].endIndex,
        children: [],
        isNamed: true,
        text: code.substring(tokens[parenStart].startIndex, tokens[parenEnd].endIndex),
      };

      for (let i = parenStart + 1; i < parenEnd; i++) {
        if (tokens[i].type === 'identifier' || tokens[i].type === 'number' || tokens[i].value === '<=') {
          conditionNode.children.push(this.createLeafNode(tokens[i], code));
        }
      }

      ifNode.children.push(conditionNode);
    }

    if (braceStart >= 0 && braceEnd >= 0) {
      const bodyNode: ASTNode = {
        id: generateId(),
        type: 'statement_block',
        startPosition: tokens[braceStart].startPosition,
        endPosition: tokens[braceEnd].endPosition,
        startIndex: tokens[braceStart].startIndex,
        endIndex: tokens[braceEnd].endIndex,
        children: [],
        isNamed: true,
        text: code.substring(tokens[braceStart].startIndex, tokens[braceEnd].endIndex),
      };

      const bodyTokens = tokens.filter((_t, idx) => idx > braceStart && idx < braceEnd);
      this.parseBodyStatements(bodyTokens, bodyNode, code);

      ifNode.children.push(bodyNode);
    }

    return ifNode;
  }

  private createReturnNode(tokens: Token[], startIdx: number, code: string): ASTNode {
    const firstToken = tokens[startIdx];
    let endIdx = startIdx + 1;

    while (endIdx < tokens.length && tokens[endIdx].value !== ';' && tokens[endIdx].value !== '\n') {
      endIdx++;
    }

    const lastToken = tokens[Math.min(endIdx, tokens.length - 1)];

    const returnNode: ASTNode = {
      id: generateId(),
      type: 'return_statement',
      startPosition: firstToken.startPosition,
      endPosition: lastToken.endPosition,
      startIndex: firstToken.startIndex,
      endIndex: lastToken.endIndex,
      children: [],
      isNamed: true,
      text: code.substring(firstToken.startIndex, lastToken.endIndex),
    };

    returnNode.children.push(this.createLeafNode(firstToken, code));

    const valueTokens = tokens.slice(startIdx + 1, endIdx);
    if (valueTokens.length > 0) {
      const expr = this.parseExpression(valueTokens, 0, code);
      if (expr) {
        returnNode.children.push(expr);
      }
    }

    return returnNode;
  }

  private createDeclarationNode(tokens: Token[], startIdx: number, code: string): ASTNode {
    const firstToken = tokens[startIdx];
    let endIdx = startIdx + 1;

    while (endIdx < tokens.length && tokens[endIdx].value !== ';') {
      endIdx++;
    }

    const lastToken = tokens[Math.min(endIdx, tokens.length - 1)];

    const declNode: ASTNode = {
      id: generateId(),
      type: 'variable_declaration',
      startPosition: firstToken.startPosition,
      endPosition: lastToken.endPosition,
      startIndex: firstToken.startIndex,
      endIndex: lastToken.endIndex,
      children: [],
      isNamed: true,
      text: code.substring(firstToken.startIndex, lastToken.endIndex),
    };

    declNode.children.push(this.createLeafNode(firstToken, code));

    const declaratorStart = startIdx + 1;
    const declaratorNode: ASTNode = {
      id: generateId(),
      type: 'variable_declarator',
      startPosition: tokens[declaratorStart]?.startPosition || firstToken.endPosition,
      endPosition: lastToken.endPosition,
      startIndex: tokens[declaratorStart]?.startIndex || firstToken.endIndex,
      endIndex: lastToken.endIndex,
      children: [],
      isNamed: true,
      text: code.substring(tokens[declaratorStart]?.startIndex || firstToken.endIndex, lastToken.endIndex),
    };

    let i = declaratorStart;
    while (i < endIdx) {
      if (tokens[i].type === 'identifier') {
        declaratorNode.children.push(this.createLeafNode(tokens[i], code));
      }
      if (tokens[i].value === '=') {
        const valueTokens = tokens.slice(i + 1, endIdx);
        const valueExpr = this.parseExpression(valueTokens, 0, code);
        if (valueExpr) {
          declaratorNode.children.push(valueExpr);
        }
        break;
      }
      i++;
    }

    declNode.children.push(declaratorNode);
    return declNode;
  }

  private createAssignmentNode(tokens: Token[], startIdx: number, code: string): ASTNode {
    const firstToken = tokens[startIdx];
    let endIdx = startIdx + 1;

    while (endIdx < tokens.length && tokens[endIdx].value !== ';') {
      endIdx++;
    }

    const lastToken = tokens[Math.min(endIdx, tokens.length - 1)];

    const assignNode: ASTNode = {
      id: generateId(),
      type: 'assignment_expression',
      startPosition: firstToken.startPosition,
      endPosition: lastToken.endPosition,
      startIndex: firstToken.startIndex,
      endIndex: lastToken.endIndex,
      children: [],
      isNamed: true,
      text: code.substring(firstToken.startIndex, lastToken.endIndex),
    };

    assignNode.children.push(this.createLeafNode(firstToken, code));

    const valueTokens = tokens.slice(startIdx + 2, endIdx);
    const valueExpr = this.parseExpression(valueTokens, 0, code);
    if (valueExpr) {
      assignNode.children.push(valueExpr);
    }

    return assignNode;
  }

  private createExpressionStatement(tokens: Token[], startIdx: number, code: string): ASTNode {
    const firstToken = tokens[startIdx];
    let endIdx = startIdx;

    let depth = 0;
    while (endIdx < tokens.length) {
      const t = tokens[endIdx];
      if (t.value === '(' || t.value === '[') depth++;
      if (t.value === ')' || t.value === ']') depth--;
      if (t.value === ';' && depth === 0) break;
      endIdx++;
    }

    const lastToken = tokens[Math.min(endIdx, tokens.length - 1)];

    const stmtNode: ASTNode = {
      id: generateId(),
      type: 'expression_statement',
      startPosition: firstToken.startPosition,
      endPosition: lastToken.endPosition,
      startIndex: firstToken.startIndex,
      endIndex: lastToken.endIndex,
      children: [],
      isNamed: true,
      text: code.substring(firstToken.startIndex, lastToken.endIndex),
    };

    const expr = this.parseExpression(tokens.slice(startIdx, endIdx), 0, code);
    if (expr) {
      stmtNode.children.push(expr);
    }

    return stmtNode;
  }

  private parseExpression(tokens: Token[], startIdx: number, code: string): ASTNode | null {
    if (startIdx >= tokens.length) return null;

    const firstToken = tokens[startIdx];
    const lastToken = tokens[tokens.length - 1];

    let hasOperators = false;
    let hasParens = false;
    let hasCalls = false;

    for (let i = startIdx; i < tokens.length; i++) {
      if (tokens[i].type === 'operator' && ['+', '-', '*', '/', '<=', '>=', '==', '!=', '<', '>'].includes(tokens[i].value)) {
        hasOperators = true;
      }
      if (tokens[i].value === '(' && i > startIdx) {
        hasCalls = true;
      }
      if (tokens[i].value === '(') hasParens = true;
    }

    if (hasCalls) {
      return this.createCallExpression(tokens, startIdx, code);
    }

    if (hasOperators) {
      const binExpr: ASTNode = {
        id: generateId(),
        type: 'binary_expression',
        startPosition: firstToken.startPosition,
        endPosition: lastToken.endPosition,
        startIndex: firstToken.startIndex,
        endIndex: lastToken.endIndex,
        children: [],
        isNamed: true,
        text: code.substring(firstToken.startIndex, lastToken.endIndex),
      };

      for (let i = startIdx; i < tokens.length; i++) {
        if (tokens[i].type === 'operator' && tokens[i].value !== '.') {
          binExpr.children.push(this.createLeafNode(tokens[i], code));
        } else if (tokens[i].type !== 'operator') {
          binExpr.children.push(this.createLeafNode(tokens[i], code));
        }
      }

      return binExpr;
    }

    if (hasParens && firstToken.value === '(') {
      const endParen = this.findMatchingParenInTokens(tokens, startIdx);
      if (endParen > 0) {
        const inner = tokens.slice(startIdx + 1, endParen);
        return this.parseExpression(inner, 0, code);
      }
    }

    if (tokens.length === 1) {
      return this.createLeafNode(firstToken, code);
    }

    const exprNode: ASTNode = {
      id: generateId(),
      type: 'expression',
      startPosition: firstToken.startPosition,
      endPosition: lastToken.endPosition,
      startIndex: firstToken.startIndex,
      endIndex: lastToken.endIndex,
      children: [],
      isNamed: false,
      text: code.substring(firstToken.startIndex, lastToken.endIndex),
    };

    for (let i = startIdx; i < tokens.length; i++) {
      exprNode.children.push(this.createLeafNode(tokens[i], code));
    }

    return exprNode;
  }

  private createCallExpression(tokens: Token[], startIdx: number, code: string): ASTNode {
    const firstToken = tokens[startIdx];
    const lastToken = tokens[tokens.length - 1];

    const callNode: ASTNode = {
      id: generateId(),
      type: 'call_expression',
      startPosition: firstToken.startPosition,
      endPosition: lastToken.endPosition,
      startIndex: firstToken.startIndex,
      endIndex: lastToken.endIndex,
      children: [],
      isNamed: true,
      text: code.substring(firstToken.startIndex, lastToken.endIndex),
    };

    const parenIdx = this.findTokenInTokens(tokens, startIdx, '(');
    if (parenIdx >= 0) {
      const funcTokens = tokens.slice(startIdx, parenIdx);
      const funcExpr = this.parseExpression(funcTokens, 0, code);
      if (funcExpr) {
        callNode.children.push(funcExpr);
      }

      const endParen = this.findMatchingParenInTokens(tokens, parenIdx);
      if (endParen >= 0) {
        const argsNode: ASTNode = {
          id: generateId(),
          type: 'arguments',
          startPosition: tokens[parenIdx].startPosition,
          endPosition: tokens[endParen].endPosition,
          startIndex: tokens[parenIdx].startIndex,
          endIndex: tokens[endParen].endIndex,
          children: [],
          isNamed: true,
          text: code.substring(tokens[parenIdx].startIndex, tokens[endParen].endIndex),
        };

        const argTokens = tokens.slice(parenIdx + 1, endParen);
        let argStart = 0;
        for (let i = 0; i < argTokens.length; i++) {
          if (argTokens[i].value === ',') {
            const arg = argTokens.slice(argStart, i);
            const argExpr = this.parseExpression(arg, 0, code);
            if (argExpr) argsNode.children.push(argExpr);
            argStart = i + 1;
          }
        }
        if (argStart < argTokens.length) {
          const arg = argTokens.slice(argStart);
          const argExpr = this.parseExpression(arg, 0, code);
          if (argExpr) argsNode.children.push(argExpr);
        }

        callNode.children.push(argsNode);
      }
    }

    return callNode;
  }

  private createLeafNode(token: Token, code: string): ASTNode {
    return {
      id: generateId(),
      type: token.type,
      startPosition: token.startPosition,
      endPosition: token.endPosition,
      startIndex: token.startIndex,
      endIndex: token.endIndex,
      children: [],
      isNamed: false,
      text: token.value,
    };
  }

  private findToken(tokens: Token[], startIdx: number, value: string): number {
    for (let i = startIdx; i < tokens.length; i++) {
      if (tokens[i].value === value) return i;
    }
    return -1;
  }

  private findTokenInTokens(tokens: Token[], startIdx: number, value: string): number {
    for (let i = startIdx; i < tokens.length; i++) {
      if (tokens[i].value === value) return i;
    }
    return -1;
  }

  private findMatchingBrace(tokens: Token[], startIdx: number): number {
    let depth = 0;
    let found = false;
    for (let i = startIdx; i < tokens.length; i++) {
      if (tokens[i].value === '{') {
        depth++;
        found = true;
      }
      if (tokens[i].value === '}') {
        depth--;
        if (found && depth === 0) return i;
      }
    }
    return -1;
  }

  private findMatchingBraceInTokens(tokens: Token[], startIdx: number): number {
    let depth = 0;
    let found = false;
    for (let i = startIdx; i < tokens.length; i++) {
      if (tokens[i].value === '{') {
        depth++;
        found = true;
      }
      if (tokens[i].value === '}') {
        depth--;
        if (found && depth === 0) return i;
      }
    }
    return -1;
  }

  private findMatchingParen(tokens: Token[], startIdx: number): number {
    let depth = 0;
    let found = false;
    for (let i = startIdx; i < tokens.length; i++) {
      if (tokens[i].value === '(') {
        depth++;
        found = true;
      }
      if (tokens[i].value === ')') {
        depth--;
        if (found && depth === 0) return i;
      }
    }
    return -1;
  }

  private findMatchingParenInTokens(tokens: Token[], startIdx: number): number {
    let depth = 0;
    let found = false;
    for (let i = startIdx; i < tokens.length; i++) {
      if (tokens[i].value === '(') {
        depth++;
        found = true;
      }
      if (tokens[i].value === ')') {
        depth--;
        if (found && depth === 0) return i;
      }
    }
    return -1;
  }

  private findTokenEnd(tokens: Token[], startIdx: number): number {
    let depth = 0;
    for (let i = startIdx; i < tokens.length; i++) {
      if (tokens[i].value === '(' || tokens[i].value === '[' || tokens[i].value === '{') depth++;
      if (tokens[i].value === ')' || tokens[i].value === ']' || tokens[i].value === '}') {
        depth--;
        if (depth === 0) return i + 1;
      }
    }
    return tokens.length;
  }

  private advanceToStatementEnd(tokens: Token[], idx: number): number {
    for (let i = idx; i < tokens.length; i++) {
      if (tokens[i].value === ';') return i + 1;
    }
    return tokens.length;
  }

  private findNextStatement(tokens: Token[], startIdx: number): number {
    for (let i = startIdx; i < tokens.length; i++) {
      if (tokens[i].value === ';') return i + 1;
    }
    return tokens.length;
  }
}

export const mockParser = new MockParser();
