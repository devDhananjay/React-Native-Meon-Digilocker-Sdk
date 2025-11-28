import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import typescript from '@rollup/plugin-typescript';
import peerDepsExternal from 'rollup-plugin-peer-deps-external';

export default {
  input: 'build/index.js',
  output: [
    {
      file: 'dist/index.js',
      format: 'cjs',
      sourcemap: true,
      exports: 'named',
    },
    {
      file: 'dist/index.esm.js',
      format: 'esm',
      sourcemap: true,
      exports: 'named',
    },
  ],
  plugins: [
    resolve({
      extensions: ['.js', '.jsx'],
      preferBuiltins: false,
    }),
    peerDepsExternal(),
    commonjs(),
  ],
  external: [
    'react',
    'react-native',
    'react-native-webview',
    '@react-native-picker/picker',
  ],
};

