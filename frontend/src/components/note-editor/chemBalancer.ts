export class Fraction {
  n: number; // Numerator
  d: number; // Denominator

  constructor(n: number, d = 1) {
    if (d === 0) throw new Error('Divisão por zero em fração');
    const g = Fraction.gcd(Math.abs(n), Math.abs(d));
    const sign = n * d < 0 ? -1 : 1;
    this.n = (sign * Math.abs(n)) / g;
    this.d = Math.abs(d) / g;
  }

  static gcd(a: number, b: number): number {
    return b === 0 ? a : Fraction.gcd(b, a % b);
  }

  static lcm(a: number, b: number): number {
    if (a === 0 || b === 0) return 0;
    return (a * b) / Fraction.gcd(a, b);
  }

  add(other: Fraction): Fraction {
    return new Fraction(this.n * other.d + other.n * this.d, this.d * other.d);
  }

  sub(other: Fraction): Fraction {
    return new Fraction(this.n * other.d - other.n * this.d, this.d * other.d);
  }

  mul(other: Fraction): Fraction {
    return new Fraction(this.n * other.n, this.d * other.d);
  }

  div(other: Fraction): Fraction {
    return new Fraction(this.n * other.d, this.d * other.n);
  }

  isZero(): boolean {
    return this.n === 0;
  }

  toString(): string {
    return this.d === 1 ? `${this.n}` : `${this.n}/${this.d}`;
  }
}

// Parses a simple formula without parentheses, e.g. C6H12O6
function parseSimpleFormula(formula: string): Record<string, number> {
  const counts: Record<string, number> = {};
  const elementRegex = /([A-Z][a-z]*)(\d*)/g;
  let match;
  while ((match = elementRegex.exec(formula)) !== null) {
    const element = match[1];
    const countStr = match[2];
    const count = countStr ? parseInt(countStr, 10) : 1;
    counts[element] = (counts[element] || 0) + count;
  }
  return counts;
}

// Parses formula with parentheses, e.g. Ca(OH)2
export function parseFormula(formula: string): Record<string, number> {
  let simplified = formula.trim().replace(/\s+/g, '');
  const parenRegex = /\(([^)]+)\)(\d*)/g;
  let match;

  // Resolve parentheses recursively or iteratively
  while ((match = parenRegex.exec(simplified)) !== null) {
    const subFormula = match[1];
    const multiplierStr = match[2];
    const multiplier = multiplierStr ? parseInt(multiplierStr, 10) : 1;
    const subCounts = parseSimpleFormula(subFormula);

    let expanded = '';
    for (const [el, count] of Object.entries(subCounts)) {
      expanded += `${el}${count * multiplier}`;
    }
    simplified = simplified.replace(match[0], expanded);
    parenRegex.lastIndex = 0; // Reset regex matching position
  }

  return parseSimpleFormula(simplified);
}

export interface BalancedEquationResult {
  success: boolean;
  balancedEquation?: string; // balanced in latex format, e.g. \ce{2 H2 + O2 -> 2 H2O}
  error?: string;
  coefficients?: number[];
}

export function balanceChemicalEquation(equation: string): BalancedEquationResult {
  try {
    const cleaned = equation.replace(/\s+/g, '');
    const sides = cleaned.split(/->|-->|=|\\rightleftharpoons/);

    if (sides.length !== 2) {
      return { success: false, error: 'A equação deve conter um separador como "->" ou "="' };
    }

    const reactantsRaw = sides[0].split('+').filter((x) => x !== '');
    const productsRaw = sides[1].split('+').filter((x) => x !== '');

    if (reactantsRaw.length === 0 || productsRaw.length === 0) {
      return { success: false, error: 'A equação deve possuir reagentes e produtos' };
    }

    const reactantsParsed = reactantsRaw.map((r) => parseFormula(r));
    const productsParsed = productsRaw.map((p) => parseFormula(p));

    // Get all unique elements in the reaction
    const elementsSet = new Set<string>();
    reactantsParsed.forEach((r) => Object.keys(r).forEach((el) => elementsSet.add(el)));
    productsParsed.forEach((p) => Object.keys(p).forEach((el) => elementsSet.add(el)));

    const elements = Array.from(elementsSet);
    const numCompounds = reactantsParsed.length + productsParsed.length;

    if (elements.length === 0) {
      return { success: false, error: 'Nenhum elemento químico identificado' };
    }

    // Build the system matrix A where Ax = 0
    // Rows = elements, Cols = compounds
    const matrix: Fraction[][] = [];
    for (let r = 0; r < elements.length; r++) {
      const element = elements[r];
      const row: Fraction[] = [];

      // Reactants (positive counts)
      for (let i = 0; i < reactantsParsed.length; i++) {
        row.push(new Fraction(reactantsParsed[i][element] || 0));
      }
      // Products (negative counts)
      for (let j = 0; j < productsParsed.length; j++) {
        row.push(new Fraction(-(productsParsed[j][element] || 0)));
      }
      matrix.push(row);
    }

    // Run RREF (Reduced Row Echelon Form)
    const rows = matrix.length;
    const cols = matrix[0].length;
    let lead = 0;

    for (let r = 0; r < rows; r++) {
      if (cols <= lead) break;
      let i = r;
      while (matrix[i][lead].isZero()) {
        i++;
        if (rows === i) {
          i = r;
          lead++;
          if (cols === lead) break;
        }
      }
      if (cols === lead) break;

      // Swap rows
      const temp = matrix[i];
      matrix[i] = matrix[r];
      matrix[r] = temp;

      // Divide pivot row by its leading value
      const lv = matrix[r][lead];
      for (let c = 0; c < cols; c++) {
        matrix[r][c] = matrix[r][c].div(lv);
      }

      // Eliminate elements in lead column for other rows
      for (let i = 0; i < rows; i++) {
        if (i !== r) {
          const lv2 = matrix[i][lead];
          for (let c = 0; c < cols; c++) {
            matrix[i][c] = matrix[i][c].sub(lv2.mul(matrix[r][c]));
          }
        }
      }
      lead++;
    }

    // Solve the RREF system
    // Find pivot columns and free columns
    const pivotCols: Record<number, number> = {}; // maps column -> row index
    const isPivot = new Array(cols).fill(false);

    let rowIdx = 0;
    for (let c = 0; c < cols; c++) {
      if (rowIdx < rows && !matrix[rowIdx][c].isZero() && matrix[rowIdx][c].n === matrix[rowIdx][c].d) {
        // Checking if matrix[rowIdx][c] is 1 (since fraction is simplified, n === d means 1)
        pivotCols[c] = rowIdx;
        isPivot[c] = true;
        rowIdx++;
      }
    }

    const freeCols: number[] = [];
    for (let c = 0; c < cols; c++) {
      if (!isPivot[c]) freeCols.push(c);
    }

    // If there are no free variables, only the trivial solution exists
    if (freeCols.length === 0) {
      return { success: false, error: 'A equação não pôde ser balanceada (sistema sem solução não trivial)' };
    }

    // We set all free variables to 1 (Fractions)
    const solution = new Array<Fraction>(cols);
    freeCols.forEach((fc) => {
      solution[fc] = new Fraction(1);
    });

    // Compute pivot variables
    for (let c = 0; c < cols; c++) {
      if (isPivot[c]) {
        const r = pivotCols[c];
        let val = new Fraction(0);
        freeCols.forEach((fc) => {
          val = val.sub(matrix[r][fc].mul(solution[fc]));
        });
        solution[c] = val;
      }
    }

    // Validate if all coefficients are positive
    for (let c = 0; c < cols; c++) {
      if (solution[c].n <= 0) {
        return {
          success: false,
          error: 'Equação impossível de balancear (coeficientes negativos ou nulos gerados)',
        };
      }
    }

    // Find LCM of all denominators to scale them to integers
    let lcm = 1;
    for (let c = 0; c < cols; c++) {
      lcm = Fraction.lcm(lcm, solution[c].d);
    }

    const intCoefficients = solution.map((frac) => (frac.n * lcm) / frac.d);

    // Reconstruct balanced equation in LaTeX format
    let balancedReactants: string[] = [];
    for (let i = 0; i < reactantsRaw.length; i++) {
      const coef = intCoefficients[i];
      const coefStr = coef === 1 ? '' : `${coef} `;
      balancedReactants.push(`${coefStr}${reactantsRaw[i]}`);
    }

    let balancedProducts: string[] = [];
    for (let j = 0; j < productsRaw.length; j++) {
      const coef = intCoefficients[reactantsRaw.length + j];
      const coefStr = coef === 1 ? '' : `${coef} `;
      balancedProducts.push(`${coefStr}${productsRaw[j]}`);
    }

    // Determine reaction separator symbol
    let sep = ' -> ';
    if (equation.includes('-->')) sep = ' --> ';
    else if (equation.includes('\\rightleftharpoons')) sep = ' \\rightleftharpoons ';
    else if (equation.includes('=')) sep = ' = ';

    const balancedEquation = `\\ce{${balancedReactants.join(' + ')}${sep}${balancedProducts.join(' + ')}}`;

    return {
      success: true,
      balancedEquation,
      coefficients: intCoefficients,
    };
  } catch (err: any) {
    return { success: false, error: err.message || 'Erro durante o balanceamento' };
  }
}
