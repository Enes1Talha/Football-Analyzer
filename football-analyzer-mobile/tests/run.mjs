import {build} from '../../node_modules/esbuild/lib/main.js';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
await build({entryPoints:[path.join(root,'tests/screens.tsx')],outfile:path.join(root,'.expo/screens.test.cjs'),bundle:true,loader:{".wav":"dataurl"},platform:'node',format:'cjs',jsx:'automatic',external:['react','react/jsx-runtime','react-test-renderer'],plugins:[{name:'native-test-boundaries',setup(b){
 const mocks={'expo-haptics':'sounds','expo-audio':'sounds','expo-sharing':'share','react-native-view-shot':'share','react-native':'native','react-native-svg':'svg','@react-native-async-storage/async-storage':'storage','expo-linking':'linking','expo-image-picker':'picker','expo-image-manipulator':'image'};
 b.onResolve({filter:/.*/},args=>{if(mocks[args.path])return {path:path.join(root,`tests/${mocks[args.path]}.tsx`)};if(args.path==='./client'&&args.importer.includes(root))return {path:path.join(root,'tests/client.ts')};if((args.path==='../account/api'||args.path==='./api')&&args.importer.includes(root))return {path:path.join(root,'tests/api.ts')};});
}}]});
createRequire(import.meta.url)(path.join(root,'.expo/screens.test.cjs'));
