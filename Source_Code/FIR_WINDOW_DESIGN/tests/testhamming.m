N = 51;

w_custom = hamming_window(N);

w_matlab = hamming(N,'symmetric').';

error_value = max(abs(w_custom-w_matlab));

fprintf('Sai so Hamming = %.12e\n',error_value);