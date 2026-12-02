
function w = rectangular_window(N)
% RECTANGULAR_WINDOW
% Tao cua so Rectangular cho bo loc FIR
%
% Dau vao:
%   N: So luong he so cua so
%
% Dau ra:
%   w: Mang he so cua so

    % Kiem tra dau vao
    if ~isscalar(N) || ~isfinite(N) || N < 2 || N ~= floor(N)
        error('N phai la so nguyen >= 2');
    end

    % Tao cua so
    w = ones(1,N);

end
