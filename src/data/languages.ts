import { LanguageConfig } from '@/types/ast';

export const languages: LanguageConfig[] = [
  {
    id: 'javascript',
    name: 'JavaScript',
    wasmUrl: 'https://unpkg.com/tree-sitter-javascript@0.20.0/tree-sitter-javascript.wasm',
    sampleCode: `function fibonacci(n) {
  if (n <= 1) return n;
  return fibonacci(n - 1) + fibonacci(n - 2);
}

const result = fibonacci(10);
console.log(result);`,
    nodeTypes: [
      'program',
      'function_declaration',
      'identifier',
      'formal_parameters',
      'statement_block',
      'if_statement',
      'return_statement',
      'binary_expression',
      'number',
      'call_expression',
      'variable_declaration',
      'variable_declarator',
      'expression_statement',
      'member_expression',
      'arguments',
      'string',
    ],
  },
  {
    id: 'python',
    name: 'Python',
    wasmUrl: 'https://unpkg.com/tree-sitter-python@0.20.0/tree-sitter-python.wasm',
    sampleCode: `def fibonacci(n):
    if n <= 1:
        return n
    return fibonacci(n - 1) + fibonacci(n - 2)

result = fibonacci(10)
print(result)`,
    nodeTypes: [
      'module',
      'function_definition',
      'identifier',
      'parameters',
      'block',
      'if_statement',
      'return_statement',
      'comparison_operator',
      'integer',
      'call',
      'expression_statement',
      'assignment',
      'argument_list',
      'string',
      'binary_operator',
    ],
  },
  {
    id: 'rust',
    name: 'Rust',
    wasmUrl: 'https://unpkg.com/tree-sitter-rust@0.20.0/tree-sitter-rust.wasm',
    sampleCode: `fn fibonacci(n: u64) -> u64 {
    if n <= 1 {
        return n;
    }
    fibonacci(n - 1) + fibonacci(n - 2)
}

fn main() {
    let result = fibonacci(10);
    println!("{}", result);
}`,
    nodeTypes: [
      'source_file',
      'function_item',
      'identifier',
      'parameters',
      'block',
      'if_expression',
      'return_expression',
      'binary_expression',
      'integer_literal',
      'call_expression',
      'let_declaration',
      'expression_statement',
      'macro_invocation',
      'token_tree',
      'string_literal',
    ],
  },
  {
    id: 'go',
    name: 'Go',
    wasmUrl: 'https://unpkg.com/tree-sitter-go@0.20.0/tree-sitter-go.wasm',
    sampleCode: `package main

import "fmt"

func fibonacci(n int) int {
    if n <= 1 {
        return n
    }
    return fibonacci(n-1) + fibonacci(n-2)
}

func main() {
    result := fibonacci(10)
    fmt.Println(result)
}`,
    nodeTypes: [
      'source_file',
      'package_clause',
      'import_declaration',
      'import_spec',
      'function_declaration',
      'identifier',
      'parameter_list',
      'block',
      'if_statement',
      'return_statement',
      'binary_expression',
      'call_expression',
      'expression_statement',
      'selector_expression',
      'argument_list',
      'int_literal',
    ],
  },
];

export const getLanguageById = (id: string): LanguageConfig | undefined => {
  return languages.find((lang) => lang.id === id);
};
