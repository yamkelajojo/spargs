import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const sourceRoot = path.join(root, 'src')
const iconFacade = path.join(sourceRoot, 'components', 'icons', 'index.tsx')
const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
const errors = []

function visit(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      visit(file)
    } else if (/\.(js|jsx|ts|tsx)$/.test(entry.name)) {
      const source = fs.readFileSync(file, 'utf8')
      if (source.includes('lucide-react')) errors.push(`${path.relative(root, file)} still imports Lucide`)
    }
  }
}

visit(sourceRoot)

if (packageJson.dependencies?.['lucide-react'] || packageJson.devDependencies?.['lucide-react']) {
  errors.push('package.json still declares lucide-react')
}

if (!fs.readFileSync(iconFacade, 'utf8').includes('@phosphor-icons/react')) {
  errors.push('the shared icon facade does not use Phosphor')
}

if (errors.length > 0) {
  console.error(errors.join('\n'))
  process.exitCode = 1
} else {
  console.log('Phosphor icon system verified')
}
