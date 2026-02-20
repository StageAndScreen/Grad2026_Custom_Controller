export const debounce = <F extends (...args: Parameters<F>) => ReturnType<F>>(func: F, waitms: number) => {
	let timeout: NodeJS.Timeout;

	const debounced = (...args: Parameters<F>) => {
		clearTimeout(timeout);
		timeout = setTimeout(() => func(...args), waitms);
	};

	return debounced;
};
