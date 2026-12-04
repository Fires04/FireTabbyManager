const path = require('path')

// Tabby načítá plugin jako CommonJS/UMD modul. Vše, co Tabby poskytuje sám
// (Angular, rxjs, tabby-*), musí zůstat externí – jinak by měl plugin vlastní
// kopii Angularu a nefungovala by injekce závislostí.
module.exports = (env, argv) => ({
    target: 'node',
    context: __dirname,
    entry: './src/index.ts',
    devtool: 'source-map',
    output: {
        path: path.resolve(__dirname, 'dist'),
        filename: 'index.js',
        libraryTarget: 'umd',
        devtoolModuleFilenameTemplate: 'webpack-tabby-places-[resource-path]',
        clean: true,
    },
    resolve: {
        extensions: ['.ts', '.js'],
    },
    module: {
        rules: [
            {
                test: /\.ts$/,
                loader: 'ts-loader',
                exclude: /node_modules/,
            },
        ],
    },
    externals: [
        /^@angular\//,
        /^@ng-bootstrap\//,
        /^rxjs(\/.*)?$/,
        /^tabby-/,
        'ngx-toastr',
        'zone.js',
    ],
    optimization: {
        minimize: false,
    },
    performance: {
        hints: false,
    },
    stats: 'errors-warnings',
})
