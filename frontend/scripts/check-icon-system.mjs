import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const sourceRoot = path.join(root, 'src')
const iconFacade = path.join(sourceRoot, 'components', 'icons', 'adapt.tsx')
const errors = []
const VENDORS = ['lucide-react', '@phosphor-icons/react', 'react-icons', '@heroicons/react']

function visit(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name)
    if (entry.isDirectory()) visit(file)
    else if (/\.(js|jsx|ts|tsx)$/.test(entry.name)) {
      const source = fs.readFileSync(file, 'utf8')
      for (const vendor of VENDORS) {
        if (new RegExp(`from ['"]${vendor}`).test(source)) errors.push(`${path.relative(root, file)} imports ${vendor}`)
      }
    }
  }
}

visit(sourceRoot)

if (!fs.readFileSync(iconFacade, 'utf8').includes('@/icons/spargs/front')) {
  errors.push('the shared icon module does not use the Spargs icons')
}

if (errors.length > 0) {
  console.error(errors.join('\n'))
  process.exitCode = 1
} else {
  console.log('Spargs icon system verified')
}
