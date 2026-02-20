// webpack.config.js
const path = require("path");
const glob = require("glob");

const CopyPlugin = require("copy-webpack-plugin");

const entryPath = "./src/client/static/ts/"; // ending in "/"
const outPath = "./dist/client/static/js/"; // ending in "/"

const entryA = glob.sync(`${entryPath}**/**.ts`).reduce(function (obj, el) {
	obj[el.replace(entryPath, "").replace("/", "_").replace(".ts", "")] = el;
	return obj;
}, {});

// ? This will get covered by typescript dev for server side and will be included as a dependency in client side, i dont think this is needed
// const entryB = glob.sync("./src/common/**/**.ts").reduce(function (obj, el) {
// 	obj[path.parse(el).name] = el;
// 	return obj;
// }, entryA);

module.exports = (env, argv) => ({
	context: path.resolve(__dirname),
	entry: entryA,
	output: {
		path: path.join(process.cwd(), outPath),
		filename: (pathData, _assetInfo) => {
			return entryA[pathData.chunk.name].replace(entryPath, "").replace("/", "_").replace(".ts", ".js")
		},
		library: {
			name: "[name]",
			type: "var"
			// export: "default"
		}
	},
	module: {
		rules: [
			{
				test: /\.(sa|sc|c)ss$/,
				use: [
					"style-loader", // creates style nodes from JS strings
					{
						loader: "css-loader", // translates CSS into CommonJS
						options: {
							importLoaders: 1
						}
					},
					"postcss-loader", // post process the compiled CSS
					"sass-loader" // compiles Sass to CSS, using Node Sass by default
				]
			},
			{
				test: /\.tsx?$/,
				use: {
					loader: "ts-loader",
					options: {
						configFile: "tsconfig.webpack.json",
						compilerOptions: {
							outDir: path.join(process.cwd(), outPath)
							// declarationDir: path.join(process.cwd(), outPath)
						}
					}
				},
				exclude: ["/node_modules/"]
			}
		]
	},
	plugins: [
		new CopyPlugin({
			patterns: [
				{
					// If absolute path is a `glob` we replace backslashes with forward slashes, because only forward slashes can be used in the `glob`
					from: path.join(__dirname, "src", "client").replace(/\\/g, "/"),
					to: path.join(__dirname, "dist", "client").replace(/\\/g, "/")
				}
			]
		}),
		// new webpack.ProvidePlugin({
        //     Buffer: ['buffer', 'Buffer'],
        // }),
	],
	resolve: {
		fallback: {
            buffer: require.resolve('buffer/'),
        },
		modules: ["node_modules"],
		extensions: [".tsx", ".ts", ".js"]
	},
	mode: "none",
	devtool: "source-map",
	performance: {
		maxEntrypointSize: 4250000, // 4 MB
		maxAssetSize: 4250000
	},
	optimization: {
		usedExports: true
	},
	watchOptions: {
		aggregateTimeout: 500,
		poll: 1000,
		ignored: ["**/node_modules/**/*.*", "package.json", "package.lock.json", "**/dist/**/*.*", "**/logs/**/*.*", "*.js"]
	},
	cache: (function () {
		return argv.env.WEBPACK_WATCH ? { type: "memory" } : { type: "filesystem" };
	})()
});
